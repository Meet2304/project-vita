"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireMember } from "@/lib/auth/session";
import { sendCriticalAlert } from "@/lib/notifications/dispatch";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_TARGET_RANGES,
  evaluateBloodPressure,
  evaluateGlucose,
  isCriticalStatus,
  statusLabel,
  type GlucoseContext,
} from "@/lib/vitals/ranges";
import { cancelFollowUpEmail } from "@/lib/notifications/dispatch";

const glucoseSchema = z.object({
  value: z.coerce.number().int().min(20).max(600),
  context: z.enum(["fasting", "pre_meal", "post_meal", "bedtime", "random"]),
  note: z.string().max(280).optional(),
});

const bpSchema = z.object({
  systolic: z.coerce.number().int().min(50).max(300),
  diastolic: z.coerce.number().int().min(30).max(200),
  pulse: z.coerce.number().int().min(30).max(250).optional().or(z.literal("")),
  note: z.string().max(280).optional(),
});

export type LogState = { error?: string };

async function completeOpenReminders(profileId: string, kind: "glucose" | "blood_pressure") {
  const supabase = await createClient();
  const { data: open } = await supabase
    .from("reminder_instances")
    .select("id")
    .eq("profile_id", profileId)
    .eq("kind", kind)
    .in("status", ["pending", "notified"])
    .order("due_at", { ascending: false })
    .limit(5);

  for (const row of open ?? []) {
    await supabase
      .from("reminder_instances")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", row.id);
    await cancelFollowUpEmail(row.id);
  }
}

export async function logGlucose(_prev: LogState, formData: FormData): Promise<LogState> {
  const parsed = glucoseSchema.safeParse({
    value: formData.get("value"),
    context: formData.get("context"),
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) return { error: "Enter a valid glucose reading." };

  const profile = await requireMember();
  const supabase = await createClient();

  const { data: inserted, error } = await supabase
    .from("glucose_readings")
    .insert({
      household_id: profile.household_id,
      profile_id: profile.id,
      value_mgdl: parsed.data.value,
      context: parsed.data.context as GlucoseContext,
      note: parsed.data.note ?? null,
      created_by: profile.id,
    })
    .select("id, measured_at")
    .single();

  if (error || !inserted) return { error: error?.message ?? "Failed to save reading." };

  const { data: ranges } = await supabase
    .from("target_ranges")
    .select("*")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const status = evaluateGlucose(
    parsed.data.value,
    parsed.data.context,
    ranges ?? DEFAULT_TARGET_RANGES,
  );

  if (isCriticalStatus(status)) {
    await sendCriticalAlert({
      householdId: profile.household_id,
      memberProfileId: profile.id,
      kind: "glucose",
      valueLabel: `${parsed.data.value} mg/dL`,
      statusLabel: statusLabel(status),
      measuredAt: inserted.measured_at,
      readingId: inserted.id,
    });
  }

  await completeOpenReminders(profile.id, "glucose");
  revalidatePath("/member/home");
  revalidatePath("/dashboard");
  redirect("/member/home");
}

export async function logBloodPressure(_prev: LogState, formData: FormData): Promise<LogState> {
  const parsed = bpSchema.safeParse({
    systolic: formData.get("systolic"),
    diastolic: formData.get("diastolic"),
    pulse: formData.get("pulse") || undefined,
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) return { error: "Enter a valid blood pressure reading." };

  const profile = await requireMember();
  const supabase = await createClient();
  const pulse =
    typeof parsed.data.pulse === "number" && !Number.isNaN(parsed.data.pulse)
      ? parsed.data.pulse
      : null;

  const { data: inserted, error } = await supabase
    .from("bp_readings")
    .insert({
      household_id: profile.household_id,
      profile_id: profile.id,
      systolic: parsed.data.systolic,
      diastolic: parsed.data.diastolic,
      pulse,
      note: parsed.data.note ?? null,
      created_by: profile.id,
    })
    .select("id, measured_at")
    .single();

  if (error || !inserted) return { error: error?.message ?? "Failed to save reading." };

  const { data: ranges } = await supabase
    .from("target_ranges")
    .select("*")
    .eq("profile_id", profile.id)
    .maybeSingle();

  const status = evaluateBloodPressure(
    parsed.data.systolic,
    parsed.data.diastolic,
    ranges ?? DEFAULT_TARGET_RANGES,
  );

  if (isCriticalStatus(status)) {
    await sendCriticalAlert({
      householdId: profile.household_id,
      memberProfileId: profile.id,
      kind: "blood_pressure",
      valueLabel: `${parsed.data.systolic}/${parsed.data.diastolic} mmHg`,
      statusLabel: statusLabel(status),
      measuredAt: inserted.measured_at,
      readingId: inserted.id,
    });
  }

  await completeOpenReminders(profile.id, "blood_pressure");
  revalidatePath("/member/home");
  revalidatePath("/dashboard");
  redirect("/member/home");
}
