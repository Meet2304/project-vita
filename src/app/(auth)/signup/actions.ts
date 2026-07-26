"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { generatePairingCode, setPairingCookie } from "@/lib/auth/pairing";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const schema = z.object({
  name: z.string().min(2).max(80),
  householdName: z.string().min(2).max(80),
  email: z.email(),
  password: z.string().min(8),
});

export type SignupState = {
  error?: string;
};

export async function signup(
  _prev: SignupState,
  formData: FormData,
): Promise<SignupState> {
  const parsed = schema.safeParse({
    name: formData.get("name"),
    householdName: formData.get("householdName"),
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: "Please fill in all fields correctly." };
  }

  const supabase = await createClient();
  const { data: authData, error: signUpError } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.name },
    },
  });

  if (signUpError) {
    return { error: signUpError.message };
  }

  const userId = authData.user?.id;
  if (!userId) {
    return { error: "Could not create account. Check email confirmation settings." };
  }

  // If email confirmation is required, session may be null — still create household via admin.
  const admin = createAdminClient();
  const pairingCode = generatePairingCode();

  const { data: household, error: householdError } = await admin
    .from("households")
    .insert({
      name: parsed.data.householdName,
      owner_id: userId,
      pairing_code: pairingCode,
    })
    .select("*")
    .single();

  if (householdError || !household) {
    return { error: householdError?.message ?? "Failed to create household." };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: userId,
    household_id: household.id,
    display_name: parsed.data.name,
    role: "caregiver",
    email: parsed.data.email,
    avatar_color: "#8BCF8A",
  });

  if (profileError) {
    return { error: profileError.message };
  }

  await admin.from("notification_preferences").insert({
    profile_id: userId,
    caregiver_alert_email: parsed.data.email,
  });

  if (authData.session) {
    await setPairingCookie(household.id);
    revalidatePath("/", "layout");
    redirect("/dashboard");
  }

  return {
    error: "Check your email to confirm your account, then sign in.",
  };
}
