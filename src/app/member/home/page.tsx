import Link from "next/link";
import { redirect } from "next/navigation";
import { Activity, Droplets, HeartPulse } from "lucide-react";
import { VitaLogo } from "@/components/brand/vita-logo";
import { Card } from "@/components/ui/card";
import { PushManager } from "@/components/push/push-manager";
import { requireMember } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function MemberHomePage() {
  let profile;
  try {
    profile = await requireMember();
  } catch {
    redirect("/member");
  }

  const supabase = await createClient();
  const [{ data: latestGlucose }, { data: latestBp }] = await Promise.all([
    supabase
      .from("glucose_readings")
      .select("value_mgdl, measured_at, context")
      .eq("profile_id", profile.id)
      .order("measured_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("bp_readings")
      .select("systolic, diastolic, measured_at")
      .eq("profile_id", profile.id)
      .order("measured_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col gap-6 px-5 py-8">
      <VitaLogo />
      <div>
        <h1 className="font-heading text-3xl font-bold">Hi, {profile.display_name}</h1>
        <p className="mt-1 text-muted">What would you like to log?</p>
      </div>

      <div className="grid gap-3">
        <Link href="/member/log/glucose" className="block">
          <Card className="flex items-center gap-4 p-5 transition hover:bg-wash">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-wash text-primary">
              <Droplets className="h-7 w-7" />
            </span>
            <div>
              <div className="font-heading text-xl font-semibold">Blood sugar</div>
              <div className="text-sm text-muted">
                {latestGlucose
                  ? `Last: ${latestGlucose.value_mgdl} mg/dL`
                  : "Tap to add a reading"}
              </div>
            </div>
          </Card>
        </Link>
        <Link href="/member/log/bp" className="block">
          <Card className="flex items-center gap-4 p-5 transition hover:bg-wash">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-wash text-primary">
              <HeartPulse className="h-7 w-7" />
            </span>
            <div>
              <div className="font-heading text-xl font-semibold">Blood pressure</div>
              <div className="text-sm text-muted">
                {latestBp
                  ? `Last: ${latestBp.systolic}/${latestBp.diastolic} mmHg`
                  : "Tap to add a reading"}
              </div>
            </div>
          </Card>
        </Link>
        <Link href="/member/history" className="block">
          <Card className="flex items-center gap-4 p-5 transition hover:bg-wash">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-wash text-primary">
              <Activity className="h-7 w-7" />
            </span>
            <div>
              <div className="font-heading text-xl font-semibold">History</div>
              <div className="text-sm text-muted">See recent readings</div>
            </div>
          </Card>
        </Link>
      </div>

      <PushManager />
    </main>
  );
}
