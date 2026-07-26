import Link from "next/link";
import { getPairedHouseholdId } from "@/lib/auth/pairing";
import { createAdminClient } from "@/lib/supabase/admin";
import { VitaLogo } from "@/components/brand/vita-logo";
import { Card } from "@/components/ui/card";
import { PairDeviceForm } from "@/components/member/pair-device-form";
import { ProfilePicker } from "@/components/member/profile-picker";

export default async function MemberEntryPage() {
  const householdId = await getPairedHouseholdId();

  if (!householdId) {
    return (
      <main className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center gap-8 px-6 py-12">
        <VitaLogo />
        <div>
          <h1 className="font-heading text-2xl font-bold">Pair this device</h1>
          <p className="mt-2 text-sm text-muted">
            Ask your caregiver for the household pairing code. You only do this once.
          </p>
        </div>
        <Card>
          <PairDeviceForm />
        </Card>
        <Link href="/" className="text-sm text-primary">
          ← Back
        </Link>
      </main>
    );
  }

  const admin = createAdminClient();
  const { data: members } = await admin
    .from("profiles")
    .select("id, display_name, avatar_color")
    .eq("household_id", householdId)
    .eq("role", "member")
    .order("display_name");

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center gap-8 px-6 py-12">
      <VitaLogo />
      <div>
        <h1 className="font-heading text-2xl font-bold">Who is using Vita?</h1>
        <p className="mt-2 text-sm text-muted">Tap your name, then enter your 4-digit PIN.</p>
      </div>
      <ProfilePicker members={members ?? []} />
      <Link href="/" className="text-sm text-primary">
        ← Back
      </Link>
    </main>
  );
}
