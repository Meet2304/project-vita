import type { ReactNode } from "react";
import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json, NotificationStatus } from "@/lib/supabase/database.types";

let resendSingleton: Resend | null = null;

export function getResendClient(): Resend {
  if (!resendSingleton) {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      throw new Error("Missing RESEND_API_KEY");
    }
    resendSingleton = new Resend(apiKey);
  }
  return resendSingleton;
}

export interface SendEmailInput {
  to: string;
  subject: string;
  react: ReactNode;
  from?: string;
  idempotencyKey: string;
  scheduledAt?: string;
  householdId?: string | null;
  profileId?: string | null;
  kind: string;
  payload?: Json;
}

export interface SendEmailResult {
  ok: boolean;
  status: NotificationStatus;
  providerMessageId: string | null;
  error: string | null;
  suppressed: boolean;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function defaultFromAlerts(): string {
  const from = process.env.RESEND_FROM_ALERTS;
  if (!from) {
    throw new Error("Missing RESEND_FROM_ALERTS");
  }
  return from;
}

async function isEmailSuppressed(email: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("email_suppressions")
    .select("email")
    .eq("email", normalizeEmail(email))
    .maybeSingle();

  return Boolean(data);
}

async function findExistingLog(idempotencyKey: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("notification_log")
    .select("id, status, provider_message_id, error")
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  return data;
}

async function writeNotificationLog(input: {
  householdId?: string | null;
  profileId?: string | null;
  kind: string;
  idempotencyKey: string;
  status: NotificationStatus;
  providerMessageId?: string | null;
  payload?: Json;
  error?: string | null;
}): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from("notification_log").upsert(
    {
      household_id: input.householdId ?? null,
      profile_id: input.profileId ?? null,
      channel: "email",
      kind: input.kind,
      idempotency_key: input.idempotencyKey,
      status: input.status,
      provider_message_id: input.providerMessageId ?? null,
      payload: input.payload ?? {},
      error: input.error ?? null,
    },
    { onConflict: "idempotency_key" },
  );

  if (error) {
    console.error("Failed to write notification_log", { error, key: input.idempotencyKey });
  }
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const to = normalizeEmail(input.to);
  const payload: Json = input.payload ?? { to, subject: input.subject, kind: input.kind };

  const existing = await findExistingLog(input.idempotencyKey);
  if (existing && existing.status !== "failed" && existing.status !== "queued") {
    return {
      ok: existing.status === "sent" || existing.status === "delivered",
      status: existing.status,
      providerMessageId: existing.provider_message_id,
      error: existing.error,
      suppressed: existing.status === "suppressed",
    };
  }

  if (await isEmailSuppressed(to)) {
    await writeNotificationLog({
      householdId: input.householdId,
      profileId: input.profileId,
      kind: input.kind,
      idempotencyKey: input.idempotencyKey,
      status: "suppressed",
      payload,
      error: "Recipient is on suppression list",
    });

    return {
      ok: false,
      status: "suppressed",
      providerMessageId: null,
      error: "Recipient is on suppression list",
      suppressed: true,
    };
  }

  await writeNotificationLog({
    householdId: input.householdId,
    profileId: input.profileId,
    kind: input.kind,
    idempotencyKey: input.idempotencyKey,
    status: "queued",
    payload,
  });

  const resend = getResendClient();

  const { data, error } = await resend.emails.send(
    {
      from: input.from ?? defaultFromAlerts(),
      to,
      subject: input.subject,
      react: input.react,
      scheduledAt: input.scheduledAt,
    },
    { idempotencyKey: input.idempotencyKey },
  );

  if (error || !data?.id) {
    const message = error?.message ?? "Unknown Resend error";
    await writeNotificationLog({
      householdId: input.householdId,
      profileId: input.profileId,
      kind: input.kind,
      idempotencyKey: input.idempotencyKey,
      status: "failed",
      payload,
      error: message,
    });

    return {
      ok: false,
      status: "failed",
      providerMessageId: null,
      error: message,
      suppressed: false,
    };
  }

  await writeNotificationLog({
    householdId: input.householdId,
    profileId: input.profileId,
    kind: input.kind,
    idempotencyKey: input.idempotencyKey,
    status: "sent",
    providerMessageId: data.id,
    payload,
  });

  return {
    ok: true,
    status: "sent",
    providerMessageId: data.id,
    error: null,
    suppressed: false,
  };
}

export async function cancelScheduledEmail(emailId: string): Promise<boolean> {
  const resend = getResendClient();
  const { error } = await resend.emails.cancel(emailId);
  return !error;
}

export function authFromAddress(): string {
  const from = process.env.RESEND_FROM_AUTH;
  if (!from) {
    throw new Error("Missing RESEND_FROM_AUTH");
  }
  return from;
}

export function appBaseUrl(): string {
  return process.env.APP_URL ?? "http://localhost:3000";
}
