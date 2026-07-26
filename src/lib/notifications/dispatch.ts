import { format } from "date-fns";
import { cancelScheduledEmail } from "@/lib/email/resend";
import { sendCriticalAlertEmail, sendReminderEmail, sendReminderHealthEmail } from "@/lib/email/templates";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ReminderKind } from "@/lib/supabase/database.types";
import { sendPushToProfile } from "@/lib/notifications/push";

const FOLLOW_UP_DELAY_MS = 45 * 60 * 1000;
const MISSED_GRACE_MS = 2 * 60 * 60 * 1000;

function kindLabel(kind: ReminderKind): string {
  return kind === "glucose" ? "blood glucose" : "blood pressure";
}

function kindPushTitle(kind: ReminderKind): string {
  return kind === "glucose" ? "Blood glucose check" : "Blood pressure check";
}

async function getInstance(instanceId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("reminder_instances")
    .select("*")
    .eq("id", instanceId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

async function getProfile(profileId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

async function getCaregiverForHousehold(householdId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("profiles")
    .select("*")
    .eq("household_id", householdId)
    .eq("role", "caregiver")
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

async function getNotificationPreferences(profileId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("notification_preferences")
    .select("*")
    .eq("profile_id", profileId)
    .maybeSingle();

  return data;
}

function resolveRecipientEmail(
  profileEmail: string | null,
  prefs: { caregiver_alert_email: string | null; email_enabled: boolean } | null,
): string | null {
  if (prefs && !prefs.email_enabled) return null;
  return profileEmail ?? prefs?.caregiver_alert_email ?? null;
}

export async function dispatchReminder(instanceId: string): Promise<void> {
  const instance = await getInstance(instanceId);
  if (!instance) {
    throw new Error("Reminder instance not found");
  }

  if (instance.status !== "pending") {
    return;
  }

  const profile = await getProfile(instance.profile_id);
  if (!profile) {
    throw new Error("Profile not found for reminder");
  }

  const prefs = await getNotificationPreferences(instance.profile_id);
  const dueLabel = format(new Date(instance.due_at), "h:mm a · MMM d");
  const pushKey = `reminder/${instance.id}/push`;
  const emailKey = `reminder/${instance.id}/email`;

  if (!prefs || prefs.push_enabled) {
    await sendPushToProfile(
      instance.profile_id,
      {
        title: kindPushTitle(instance.kind),
        body: `Time to log your ${kindLabel(instance.kind)} reading.`,
        url: "/member",
        tag: `reminder-${instance.id}`,
        data: { instanceId: instance.id, kind: instance.kind },
      },
      {
        householdId: instance.household_id,
        kind: "reminder_push",
        idempotencyKey: pushKey,
      },
    );
  }

  const recipientEmail = resolveRecipientEmail(profile.email, prefs);
  let followUpEmailId: string | null = null;

  if (recipientEmail) {
    const scheduledAt = new Date(Date.now() + FOLLOW_UP_DELAY_MS).toISOString();
    const emailResult = await sendReminderEmail({
      to: recipientEmail,
      memberName: profile.display_name,
      kind: instance.kind,
      dueLabel,
      idempotencyKey: emailKey,
      scheduledAt,
      householdId: instance.household_id,
      profileId: instance.profile_id,
    });

    followUpEmailId = emailResult.providerMessageId;
  }

  const admin = createAdminClient();
  await admin
    .from("reminder_instances")
    .update({
      status: "notified",
      follow_up_email_id: followUpEmailId,
    })
    .eq("id", instance.id);
}

export async function cancelFollowUpEmail(instanceId: string): Promise<void> {
  const instance = await getInstance(instanceId);
  if (!instance?.follow_up_email_id) return;

  const cancelled = await cancelScheduledEmail(instance.follow_up_email_id);
  const admin = createAdminClient();

  if (cancelled) {
    await admin.from("notification_log").upsert(
      {
        household_id: instance.household_id,
        profile_id: instance.profile_id,
        channel: "email",
        kind: "reminder_cancel",
        idempotency_key: `reminder/${instance.id}/email/cancel`,
        status: "cancelled",
        provider_message_id: instance.follow_up_email_id,
        payload: { instanceId: instance.id },
      },
      { onConflict: "idempotency_key" },
    );
  }

  await admin
    .from("reminder_instances")
    .update({ follow_up_email_id: null })
    .eq("id", instance.id);
}

export async function markMissedAndAlertCaregiver(instanceId: string): Promise<void> {
  const instance = await getInstance(instanceId);
  if (!instance) return;

  if (instance.status === "completed" || instance.status === "missed" || instance.status === "cancelled") {
    return;
  }

  const admin = createAdminClient();

  if (instance.follow_up_email_id) {
    await cancelFollowUpEmail(instanceId);
  }

  await admin
    .from("reminder_instances")
    .update({ status: "missed" })
    .eq("id", instance.id);

  const member = await getProfile(instance.profile_id);
  const caregiver = await getCaregiverForHousehold(instance.household_id);
  if (!member || !caregiver) return;

  const caregiverPrefs = await getNotificationPreferences(caregiver.id);
  const alertEmail =
    caregiverPrefs?.caregiver_alert_email ?? caregiver.email ?? null;

  if (!alertEmail || caregiverPrefs?.email_enabled === false) return;

  const dueLabel = format(new Date(instance.due_at), "h:mm a · MMM d");
  const issue = `Missed ${kindLabel(instance.kind)} reminder scheduled for ${dueLabel}.`;

  await sendReminderHealthEmail({
    to: alertEmail,
    caregiverName: caregiver.display_name,
    memberName: member.display_name,
    issue,
    idempotencyKey: `reminder/${instance.id}/missed`,
    householdId: instance.household_id,
    profileId: caregiver.id,
  });
}

export interface SendCriticalAlertInput {
  householdId: string;
  memberProfileId: string;
  kind: ReminderKind;
  valueLabel: string;
  statusLabel: string;
  measuredAt: string;
  readingId: string;
}

export async function sendCriticalAlert(input: SendCriticalAlertInput): Promise<void> {
  const admin = createAdminClient();

  const { data: member } = await admin
    .from("profiles")
    .select("*")
    .eq("id", input.memberProfileId)
    .maybeSingle();

  if (!member) return;

  const caregiver = await getCaregiverForHousehold(input.householdId);
  if (!caregiver) return;

  const prefs = await getNotificationPreferences(caregiver.id);
  if (prefs && !prefs.critical_alerts_enabled) return;

  const alertEmail = prefs?.caregiver_alert_email ?? caregiver.email ?? null;
  if (!alertEmail || prefs?.email_enabled === false) return;

  await sendCriticalAlertEmail({
    to: alertEmail,
    memberName: member.display_name,
    kind: input.kind,
    valueLabel: input.valueLabel,
    statusLabel: input.statusLabel,
    measuredAt: input.measuredAt,
    idempotencyKey: `critical/${input.kind}/${input.readingId}`,
    householdId: input.householdId,
    profileId: caregiver.id,
  });

  if (!prefs || prefs.push_enabled) {
    await sendPushToProfile(
      caregiver.id,
      {
        title: "Critical reading alert",
        body: `${member.display_name}: ${input.valueLabel} (${input.statusLabel})`,
        url: "/dashboard",
        tag: `critical-${input.readingId}`,
      },
      {
        householdId: input.householdId,
        kind: "critical_alert_push",
        idempotencyKey: `critical/${input.kind}/${input.readingId}/push`,
      },
    );
  }
}

export function missedGraceMs(): number {
  return MISSED_GRACE_MS;
}

export { FOLLOW_UP_DELAY_MS, MISSED_GRACE_MS };
