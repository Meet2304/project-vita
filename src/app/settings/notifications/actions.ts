"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCaregiver } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  profileId: z.string().uuid(),
  pushEnabled: z.enum(["on", "off"]),
  emailEnabled: z.enum(["on", "off"]),
  digestCadence: z.enum(["none", "daily", "weekly"]),
  criticalAlertsEnabled: z.enum(["on", "off"]),
  caregiverAlertEmail: z.string().email().optional().or(z.literal("")),
  quietHoursStart: z.string().optional(),
  quietHoursEnd: z.string().optional(),
});

export type PrefsState = { error?: string; ok?: boolean };

export async function updateNotificationPrefs(
  _prev: PrefsState,
  formData: FormData,
): Promise<PrefsState> {
  const parsed = schema.safeParse({
    profileId: formData.get("profileId"),
    pushEnabled: formData.get("pushEnabled"),
    emailEnabled: formData.get("emailEnabled"),
    digestCadence: formData.get("digestCadence"),
    criticalAlertsEnabled: formData.get("criticalAlertsEnabled"),
    caregiverAlertEmail: formData.get("caregiverAlertEmail") || "",
    quietHoursStart: formData.get("quietHoursStart") || undefined,
    quietHoursEnd: formData.get("quietHoursEnd") || undefined,
  });

  if (!parsed.success) {
    return { error: "Check the notification settings." };
  }

  const caregiver = await requireCaregiver();
  const supabase = await createClient();

  const { data: target } = await supabase
    .from("profiles")
    .select("id, household_id")
    .eq("id", parsed.data.profileId)
    .eq("household_id", caregiver.household_id)
    .maybeSingle();

  if (!target) return { error: "Profile not found." };

  const { error } = await supabase.from("notification_preferences").upsert({
    profile_id: parsed.data.profileId,
    push_enabled: parsed.data.pushEnabled === "on",
    email_enabled: parsed.data.emailEnabled === "on",
    digest_cadence: parsed.data.digestCadence,
    critical_alerts_enabled: parsed.data.criticalAlertsEnabled === "on",
    caregiver_alert_email: parsed.data.caregiverAlertEmail || null,
    quiet_hours_start: parsed.data.quietHoursStart || null,
    quiet_hours_end: parsed.data.quietHoursEnd || null,
    updated_at: new Date().toISOString(),
  });

  if (error) return { error: error.message };

  revalidatePath("/settings/notifications");
  revalidatePath("/dashboard");
  return { ok: true };
}
