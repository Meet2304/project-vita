import webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Json, NotificationStatus } from "@/lib/supabase/database.types";

let vapidConfigured = false;

function ensureVapidConfigured(): void {
  if (vapidConfigured) return;

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    throw new Error("Missing VAPID configuration");
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
}

export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  data?: Record<string, string>;
}

export interface SendPushResult {
  sent: number;
  failed: number;
  removed: number;
}

async function writePushLog(input: {
  householdId?: string | null;
  profileId: string;
  kind: string;
  idempotencyKey: string;
  status: NotificationStatus;
  payload?: Json;
  error?: string | null;
  providerMessageId?: string | null;
}): Promise<void> {
  const admin = createAdminClient();
  await admin.from("notification_log").upsert(
    {
      household_id: input.householdId ?? null,
      profile_id: input.profileId,
      channel: "push",
      kind: input.kind,
      idempotency_key: input.idempotencyKey,
      status: input.status,
      payload: input.payload ?? {},
      error: input.error ?? null,
      provider_message_id: input.providerMessageId ?? null,
    },
    { onConflict: "idempotency_key" },
  );
}

function isExpiredSubscriptionStatus(statusCode: number): boolean {
  return statusCode === 400 || statusCode === 403 || statusCode === 404 || statusCode === 410;
}

export async function sendPushToProfile(
  profileId: string,
  payload: PushPayload,
  options?: {
    householdId?: string | null;
    kind?: string;
    idempotencyKey?: string;
  },
): Promise<SendPushResult> {
  ensureVapidConfigured();

  const admin = createAdminClient();
  const { data: subscriptions, error } = await admin
    .from("push_subscriptions")
    .select("*")
    .eq("profile_id", profileId);

  if (error) {
    throw new Error(error.message);
  }

  if (!subscriptions?.length) {
    if (options?.idempotencyKey) {
      await writePushLog({
        householdId: options.householdId,
        profileId,
        kind: options.kind ?? "push",
        idempotencyKey: options.idempotencyKey,
        status: "failed",
        payload: payload as unknown as Json,
        error: "No push subscriptions",
      });
    }
    return { sent: 0, failed: 0, removed: 0 };
  }

  const pushBody = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url,
    tag: payload.tag,
    data: payload.data,
  });

  let sent = 0;
  let failed = 0;
  let removed = 0;

  for (const subscription of subscriptions) {
    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.p256dh,
            auth: subscription.auth,
          },
        },
        pushBody,
      );

      sent += 1;
      await admin
        .from("push_subscriptions")
        .update({
          last_success_at: new Date().toISOString(),
          failure_count: 0,
          updated_at: new Date().toISOString(),
        })
        .eq("id", subscription.id);
    } catch (err) {
      failed += 1;
      const statusCode =
        typeof err === "object" && err !== null && "statusCode" in err
          ? Number((err as { statusCode: number }).statusCode)
          : 0;

      if (isExpiredSubscriptionStatus(statusCode)) {
        await admin.from("push_subscriptions").delete().eq("id", subscription.id);
        removed += 1;
      } else {
        await admin
          .from("push_subscriptions")
          .update({
            failure_count: subscription.failure_count + 1,
            updated_at: new Date().toISOString(),
          })
          .eq("id", subscription.id);
      }
    }
  }

  if (options?.idempotencyKey) {
    await writePushLog({
      householdId: options.householdId,
      profileId,
      kind: options.kind ?? "push",
      idempotencyKey: options.idempotencyKey,
      status: sent > 0 ? "sent" : "failed",
      payload: payload as unknown as Json,
      error: sent > 0 ? null : "All push deliveries failed",
    });
  }

  return { sent, failed, removed };
}

export function getVapidPublicKey(): string {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!key) {
    throw new Error("Missing NEXT_PUBLIC_VAPID_PUBLIC_KEY");
  }
  return key;
}
