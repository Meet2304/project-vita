import { AuthEmail } from "../../../emails/auth";
import { CriticalAlertEmail, type CriticalAlertKind } from "../../../emails/critical-alert";
import { DigestEmail, type DigestItem } from "../../../emails/digest";
import { ReminderEmail, type ReminderKind } from "../../../emails/reminder";
import { ReminderHealthEmail } from "../../../emails/reminder-health";
import { appBaseUrl, authFromAddress, sendEmail, type SendEmailResult } from "@/lib/email/resend";

export interface SendReminderEmailInput {
  to: string;
  memberName: string;
  kind: ReminderKind;
  dueLabel: string;
  idempotencyKey: string;
  scheduledAt?: string;
  householdId?: string | null;
  profileId?: string | null;
}

export interface SendCriticalAlertEmailInput {
  to: string;
  memberName: string;
  kind: CriticalAlertKind;
  valueLabel: string;
  statusLabel: string;
  measuredAt: string;
  idempotencyKey: string;
  householdId?: string | null;
  profileId?: string | null;
}

export interface SendDigestEmailInput {
  to: string;
  caregiverName: string;
  periodLabel: string;
  items: DigestItem[];
  idempotencyKey: string;
  householdId?: string | null;
  profileId?: string | null;
}

export interface SendReminderHealthEmailInput {
  to: string;
  caregiverName: string;
  memberName: string;
  issue: string;
  idempotencyKey: string;
  householdId?: string | null;
  profileId?: string | null;
}

export interface SendAuthEmailInput {
  to: string;
  subject: string;
  preview: string;
  heading: string;
  body: string;
  actionUrl: string;
  actionLabel: string;
  idempotencyKey: string;
}

function reminderSubject(kind: ReminderKind, dueLabel: string): string {
  const label = kind === "glucose" ? "Blood glucose" : "Blood pressure";
  return `${label} reminder · ${dueLabel}`;
}

export async function sendReminderEmail(input: SendReminderEmailInput): Promise<SendEmailResult> {
  const appUrl = appBaseUrl();
  return sendEmail({
    to: input.to,
    subject: reminderSubject(input.kind, input.dueLabel),
    react: ReminderEmail({
      memberName: input.memberName,
      kind: input.kind,
      dueLabel: input.dueLabel,
      appUrl,
    }),
    idempotencyKey: input.idempotencyKey,
    scheduledAt: input.scheduledAt,
    householdId: input.householdId,
    profileId: input.profileId,
    kind: "reminder",
    payload: {
      kind: input.kind,
      dueLabel: input.dueLabel,
      scheduledAt: input.scheduledAt ?? null,
    },
  });
}

export async function sendCriticalAlertEmail(
  input: SendCriticalAlertEmailInput,
): Promise<SendEmailResult> {
  const appUrl = appBaseUrl();
  const label = input.kind === "glucose" ? "glucose" : "blood pressure";

  return sendEmail({
    to: input.to,
    subject: `Critical ${label} alert · ${input.memberName}`,
    react: CriticalAlertEmail({
      memberName: input.memberName,
      kind: input.kind,
      valueLabel: input.valueLabel,
      statusLabel: input.statusLabel,
      measuredAt: input.measuredAt,
      appUrl,
    }),
    idempotencyKey: input.idempotencyKey,
    householdId: input.householdId,
    profileId: input.profileId,
    kind: "critical_alert",
    payload: {
      kind: input.kind,
      valueLabel: input.valueLabel,
      statusLabel: input.statusLabel,
      measuredAt: input.measuredAt,
    },
  });
}

export async function sendDigestEmail(input: SendDigestEmailInput): Promise<SendEmailResult> {
  const appUrl = appBaseUrl();

  return sendEmail({
    to: input.to,
    subject: `Vita ${input.periodLabel} digest`,
    react: DigestEmail({
      caregiverName: input.caregiverName,
      periodLabel: input.periodLabel,
      items: input.items,
      appUrl,
    }),
    idempotencyKey: input.idempotencyKey,
    householdId: input.householdId,
    profileId: input.profileId,
    kind: "digest",
    payload: {
      periodLabel: input.periodLabel,
      itemCount: input.items.length,
    },
  });
}

export async function sendReminderHealthEmail(
  input: SendReminderHealthEmailInput,
): Promise<SendEmailResult> {
  const appUrl = appBaseUrl();

  return sendEmail({
    to: input.to,
    subject: `Reminder issue · ${input.memberName}`,
    react: ReminderHealthEmail({
      caregiverName: input.caregiverName,
      memberName: input.memberName,
      issue: input.issue,
      appUrl,
    }),
    idempotencyKey: input.idempotencyKey,
    householdId: input.householdId,
    profileId: input.profileId,
    kind: "reminder_health",
    payload: {
      memberName: input.memberName,
      issue: input.issue,
    },
  });
}

export async function sendAuthEmailTemplate(input: SendAuthEmailInput): Promise<SendEmailResult> {
  return sendEmail({
    to: input.to,
    from: authFromAddress(),
    subject: input.subject,
    react: AuthEmail({
      subject: input.subject,
      preview: input.preview,
      heading: input.heading,
      body: input.body,
      actionUrl: input.actionUrl,
      actionLabel: input.actionLabel,
    }),
    idempotencyKey: input.idempotencyKey,
    kind: "auth",
    payload: {
      preview: input.preview,
      heading: input.heading,
    },
  });
}
