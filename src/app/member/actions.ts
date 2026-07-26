"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getPairedHouseholdId, setPairingCookie } from "@/lib/auth/pairing";
import { hashPin, isLocked, isValidPin, nextLockUntil, verifyPin } from "@/lib/auth/pin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type MemberActionState = { error?: string };

export async function pairDevice(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const code = String(formData.get("pairingCode") ?? "")
    .trim()
    .toUpperCase();

  if (code.length < 6) {
    return { error: "Enter the household pairing code from the caregiver." };
  }

  const admin = createAdminClient();
  const { data: household } = await admin
    .from("households")
    .select("id")
    .eq("pairing_code", code)
    .maybeSingle();

  if (!household) {
    return { error: "That pairing code was not found." };
  }

  await setPairingCookie(household.id);
  revalidatePath("/member");
  redirect("/member");
}

export async function verifyMemberPin(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const profileId = String(formData.get("profileId") ?? "");
  const pin = String(formData.get("pin") ?? "");

  if (!profileId || !isValidPin(pin)) {
    return { error: "Enter your 4-digit PIN." };
  }

  const householdId = await getPairedHouseholdId();
  if (!householdId) {
    return { error: "This device is not paired. Enter a pairing code first." };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("*")
    .eq("id", profileId)
    .eq("household_id", householdId)
    .eq("role", "member")
    .maybeSingle();

  if (!profile) {
    return { error: "Profile not found on this household." };
  }

  const { data: creds } = await admin
    .from("member_credentials")
    .select("*")
    .eq("profile_id", profileId)
    .maybeSingle();

  if (!creds) {
    return { error: "PIN is not set up for this profile." };
  }

  if (isLocked(creds.locked_until)) {
    return { error: "Too many attempts. Try again later." };
  }

  const ok = await verifyPin(pin, creds.pin_hash);
  if (!ok) {
    const failed = creds.failed_attempts + 1;
    const lockedUntil = nextLockUntil(failed);
    await admin
      .from("member_credentials")
      .update({
        failed_attempts: failed,
        locked_until: lockedUntil?.toISOString() ?? null,
        updated_at: new Date().toISOString(),
      })
      .eq("profile_id", profileId);
    return { error: "Incorrect PIN." };
  }

  await admin
    .from("member_credentials")
    .update({
      failed_attempts: 0,
      locked_until: null,
      updated_at: new Date().toISOString(),
    })
    .eq("profile_id", profileId);

  // Mint session via magic link OTP
  const email = profile.email ?? `member.${profile.id}@vita.local`;
  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: "magiclink",
    email,
  });

  if (linkError || !linkData.properties?.email_otp) {
    // Fallback: update user with temporary password and sign in
    const tempPassword = `Vita!${crypto.randomUUID()}`;
    const { error: updateError } = await admin.auth.admin.updateUserById(profile.id, {
      password: tempPassword,
      email_confirm: true,
    });
    if (updateError) {
      return { error: "Could not start session. Try again." };
    }
    const supabase = await createClient();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password: tempPassword,
    });
    if (signInError) {
      return { error: signInError.message };
    }
  } else {
    const supabase = await createClient();
    const { error: otpError } = await supabase.auth.verifyOtp({
      email,
      token: linkData.properties.email_otp,
      type: "email",
    });
    if (otpError) {
      return { error: otpError.message };
    }
  }

  await admin
    .from("profiles")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", profile.id);

  revalidatePath("/", "layout");
  redirect("/member/home");
}

export async function createMemberProfile(
  _prev: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const displayName = String(formData.get("displayName") ?? "").trim();
  const pin = String(formData.get("pin") ?? "");

  if (displayName.length < 2) {
    return { error: "Enter a display name." };
  }
  if (!isValidPin(pin)) {
    return { error: "PIN must be exactly 4 digits." };
  }

  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const caregiverId = claims?.claims?.sub;
  if (typeof caregiverId !== "string") {
    return { error: "Not authenticated." };
  }

  const { data: caregiver } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", caregiverId)
    .eq("role", "caregiver")
    .maybeSingle();

  if (!caregiver) {
    return { error: "Only caregivers can add members." };
  }

  const admin = createAdminClient();
  const syntheticEmail = `member.${crypto.randomUUID()}@vita.local`;
  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: syntheticEmail,
    email_confirm: true,
    user_metadata: { display_name: displayName },
    app_metadata: { household_id: caregiver.household_id, role: "member" },
  });

  if (createError || !created.user) {
    return { error: createError?.message ?? "Failed to create member." };
  }

  const colors = ["#8BCF8A", "#2E7D32", "#DDEED9", "#5F7368", "#0F2A1F"];
  const avatarColor = colors[Math.floor(Math.random() * colors.length)] ?? "#8BCF8A";

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    household_id: caregiver.household_id,
    display_name: displayName,
    role: "member",
    email: syntheticEmail,
    avatar_color: avatarColor,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: profileError.message };
  }

  const pinHash = await hashPin(pin);
  await admin.from("member_credentials").insert({
    profile_id: created.user.id,
    pin_hash: pinHash,
  });

  await admin.from("target_ranges").insert({ profile_id: created.user.id });
  await admin.from("notification_preferences").insert({ profile_id: created.user.id });

  revalidatePath("/dashboard");
  revalidatePath("/settings/members");
  return {};
}
