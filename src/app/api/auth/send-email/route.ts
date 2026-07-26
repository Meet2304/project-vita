import { NextResponse } from "next/server";
import { z } from "zod";
import { appBaseUrl } from "@/lib/email/resend";
import { sendAuthEmailTemplate } from "@/lib/email/templates";

const hookSchema = z.object({
  user: z.object({
    id: z.string(),
    email: z.email(),
  }),
  email_data: z.object({
    token: z.string().optional(),
    token_hash: z.string(),
    redirect_to: z.string().optional(),
    email_action_type: z.enum([
      "signup",
      "invite",
      "magiclink",
      "recovery",
      "email_change",
      "email",
    ]),
    site_url: z.string().optional(),
  }),
});

type EmailActionType = z.infer<typeof hookSchema>["email_data"]["email_action_type"];

function verifyHookSecret(request: Request): boolean {
  const secret = process.env.SEND_EMAIL_HOOK_SECRET;
  if (!secret) return true;

  const headerSecret =
    request.headers.get("x-hook-secret") ??
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
    "";

  return headerSecret === secret;
}

function buildConfirmUrl(
  tokenHash: string,
  actionType: EmailActionType,
  redirectTo?: string,
): string {
  const base = appBaseUrl();
  const params = new URLSearchParams({
    token_hash: tokenHash,
    type: actionType,
  });

  if (redirectTo) {
    params.set("redirect_to", redirectTo);
  }

  return `${base}/auth/confirm?${params.toString()}`;
}

function copyForAction(actionType: EmailActionType): {
  subject: string;
  preview: string;
  heading: string;
  body: string;
  actionLabel: string;
} {
  switch (actionType) {
    case "signup":
      return {
        subject: "Confirm your Vita account",
        preview: "Confirm your email to finish creating your Vita account",
        heading: "Confirm your email",
        body: "Thanks for signing up for Vita. Confirm your email address to start monitoring household health.",
        actionLabel: "Confirm email",
      };
    case "invite":
      return {
        subject: "You are invited to Vita",
        preview: "Accept your invitation to join a Vita household",
        heading: "Join your household on Vita",
        body: "You have been invited to join a Vita household. Accept the invitation to get started.",
        actionLabel: "Accept invitation",
      };
    case "magiclink":
      return {
        subject: "Your Vita sign-in link",
        preview: "Sign in to Vita with your secure magic link",
        heading: "Sign in to Vita",
        body: "Use the button below to sign in securely. This link expires soon.",
        actionLabel: "Sign in",
      };
    case "recovery":
      return {
        subject: "Reset your Vita password",
        preview: "Reset the password for your Vita account",
        heading: "Reset your password",
        body: "We received a request to reset your Vita password. If you did not request this, you can ignore this email.",
        actionLabel: "Reset password",
      };
    case "email_change":
      return {
        subject: "Confirm your new email for Vita",
        preview: "Confirm the email change for your Vita account",
        heading: "Confirm email change",
        body: "Confirm this email address to complete the change on your Vita account.",
        actionLabel: "Confirm new email",
      };
    case "email":
    default:
      return {
        subject: "Vita account verification",
        preview: "Verify your email for Vita",
        heading: "Verify your email",
        body: "Please verify your email address to continue using Vita.",
        actionLabel: "Verify email",
      };
  }
}

export async function POST(request: Request) {
  if (!verifyHookSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = hookSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { user, email_data: emailData } = parsed.data;
  const copy = copyForAction(emailData.email_action_type);
  const actionUrl = buildConfirmUrl(
    emailData.token_hash,
    emailData.email_action_type,
    emailData.redirect_to,
  );

  const result = await sendAuthEmailTemplate({
    to: user.email,
    subject: copy.subject,
    preview: copy.preview,
    heading: copy.heading,
    body: copy.body,
    actionUrl,
    actionLabel: copy.actionLabel,
    idempotencyKey: `auth/${emailData.email_action_type}/${emailData.token_hash}`,
  });

  if (!result.ok && result.status !== "suppressed") {
    return NextResponse.json({ error: result.error ?? "Failed to send auth email" }, { status: 500 });
  }

  return NextResponse.json({});
}
