"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCaregiver } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  profileId: z.string().uuid(),
  kind: z.enum(["glucose", "blood_pressure"]),
  times: z.string().min(1),
  timezone: z.string().min(1),
});

export type ReminderFormState = { error?: string; ok?: boolean };

export async function createReminderSchedule(
  _prev: ReminderFormState,
  formData: FormData,
): Promise<ReminderFormState> {
  const parsed = schema.safeParse({
    profileId: formData.get("profileId"),
    kind: formData.get("kind"),
    times: formData.get("times"),
    timezone: formData.get("timezone"),
  });

  if (!parsed.success) {
    return { error: "Check the form fields." };
  }

  const timesOfDay = parsed.data.times
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);

  if (timesOfDay.length === 0 || timesOfDay.some((t) => !/^\d{2}:\d{2}$/.test(t))) {
    return { error: "Times must look like 08:00,14:00" };
  }

  const caregiver = await requireCaregiver();
  const supabase = await createClient();

  const { data: member } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", parsed.data.profileId)
    .eq("household_id", caregiver.household_id)
    .maybeSingle();

  if (!member) return { error: "Member not found." };

  const { error } = await supabase.from("reminder_schedules").insert({
    household_id: caregiver.household_id,
    profile_id: parsed.data.profileId,
    kind: parsed.data.kind,
    times_of_day: timesOfDay.map((t) => `${t}:00`),
    timezone: parsed.data.timezone,
    active: true,
  });

  if (error) return { error: error.message };

  revalidatePath("/settings/reminders");
  return { ok: true };
}

export async function toggleReminder(scheduleId: string, active: boolean) {
  const caregiver = await requireCaregiver();
  const supabase = await createClient();
  await supabase
    .from("reminder_schedules")
    .update({ active })
    .eq("id", scheduleId)
    .eq("household_id", caregiver.household_id);
  revalidatePath("/settings/reminders");
}
