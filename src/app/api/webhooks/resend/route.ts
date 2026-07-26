import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getResendClient } from "@/lib/email/resend";

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

interface SuppressionPayload {
  email: string;
  reason: string;
  origin: string;
  source_id?: string | null;
}

async function upsertSuppression(entry: SuppressionPayload): Promise<void> {
  const admin = createAdminClient();
  await admin.from("email_suppressions").upsert(
    {
      email: normalizeEmail(entry.email),
      reason: entry.reason,
      origin: entry.origin,
      source_id: entry.source_id ?? null,
    },
    { onConflict: "email" },
  );
}

function extractEmails(payload: Record<string, unknown>): string[] {
  const emails = new Set<string>();

  const to = payload.to;
  if (typeof to === "string") emails.add(to);
  if (Array.isArray(to)) {
    for (const item of to) {
      if (typeof item === "string") emails.add(item);
    }
  }

  const email = payload.email;
  if (typeof email === "string") emails.add(email);

  return [...emails];
}

export async function POST(request: Request) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 500 });
  }

  const payloadText = await request.text();

  let event: { type: string; data: Record<string, unknown> };
  try {
    const resend = getResendClient();
    event = resend.webhooks.verify({
      payload: payloadText,
      headers: {
        id: request.headers.get("svix-id") ?? "",
        timestamp: request.headers.get("svix-timestamp") ?? "",
        signature: request.headers.get("svix-signature") ?? "",
      },
      webhookSecret,
    }) as unknown as { type: string; data: Record<string, unknown> };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid webhook signature";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  const emails = extractEmails(event.data);
  const sourceId =
    typeof event.data.email_id === "string"
      ? event.data.email_id
      : typeof event.data.id === "string"
        ? event.data.id
        : null;

  switch (event.type) {
    case "email.bounced": {
      const bounce = event.data.bounce as { type?: string; message?: string } | undefined;
      for (const email of emails) {
        await upsertSuppression({
          email,
          reason: bounce?.type ?? "bounce",
          origin: "resend_webhook",
          source_id: sourceId,
        });
      }
      break;
    }
    case "email.complained": {
      for (const email of emails) {
        await upsertSuppression({
          email,
          reason: "complaint",
          origin: "resend_webhook",
          source_id: sourceId,
        });
      }
      break;
    }
    case "email.suppressed":
    case "suppression.added": {
      const suppressed = event.data.suppressed as { type?: string; message?: string } | undefined;
      for (const email of emails) {
        await upsertSuppression({
          email,
          reason: suppressed?.type ?? "suppressed",
          origin: "resend_webhook",
          source_id: sourceId,
        });
      }
      break;
    }
    default:
      break;
  }

  return NextResponse.json({ ok: true });
}
