import Link from "next/link";
import { redirect } from "next/navigation";
import { Bell, Settings, Users } from "lucide-react";
import { VitaLogo } from "@/components/brand/vita-logo";
import { DotGrid } from "@/components/charts/dot-grid";
import { MetricCard } from "@/components/ui/metric-card";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { ReminderHealthPanel } from "@/components/dashboard/reminder-health-panel";
import { requireCaregiver } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import {
  DEFAULT_TARGET_RANGES,
  evaluateBloodPressure,
  evaluateGlucose,
  statusLabel,
} from "@/lib/vitals/ranges";

export default async function DashboardPage() {
  let caregiver;
  try {
    caregiver = await requireCaregiver();
  } catch {
    redirect("/login");
  }

  const supabase = await createClient();

  const [
    { data: household },
    { data: members },
    { data: glucose },
    { data: bp },
    { data: missed },
    { data: prefs },
  ] = await Promise.all([
    supabase.from("households").select("*").eq("id", caregiver.household_id).maybeSingle(),
    supabase
      .from("profiles")
      .select("*")
      .eq("household_id", caregiver.household_id)
      .eq("role", "member")
      .order("display_name"),
    supabase
      .from("glucose_readings")
      .select("*")
      .eq("household_id", caregiver.household_id)
      .order("measured_at", { ascending: false })
      .limit(100),
    supabase
      .from("bp_readings")
      .select("*")
      .eq("household_id", caregiver.household_id)
      .order("measured_at", { ascending: false })
      .limit(100),
    supabase
      .from("reminder_instances")
      .select("id, due_at, kind, status, profile_id")
      .eq("household_id", caregiver.household_id)
      .eq("status", "missed")
      .order("due_at", { ascending: false })
      .limit(10),
    supabase
      .from("notification_preferences")
      .select("*")
      .eq("profile_id", caregiver.id)
      .maybeSingle(),
  ]);

  const memberList = members ?? [];
  const glucoseList = glucose ?? [];
  const bpList = bp ?? [];
  const memberIds = memberList.map((m) => m.id);
  const { data: subscriptionRows } = memberIds.length
    ? await supabase
        .from("push_subscriptions")
        .select("profile_id, last_success_at, failure_count, updated_at")
        .in("profile_id", memberIds)
    : { data: [] as Array<{
        profile_id: string;
        last_success_at: string | null;
        failure_count: number;
        updated_at: string;
      }> };
  const subscriptions = subscriptionRows ?? [];

  const weekDays = ["M", "T", "W", "T", "F", "S", "S"];
  const consistency = weekDays.map((_, i) => {
    const day = new Date();
    day.setDate(day.getDate() - (6 - i));
    const key = day.toDateString();
    const count = glucoseList.filter((g) => new Date(g.measured_at).toDateString() === key).length;
    return count >= 2 ? 2 : count === 1 ? 1 : 0;
  });

  const healthIssues = memberList.flatMap((member) => {
    const subs = subscriptions.filter((s) => s.profile_id === member.id);
    const issues: { memberName: string; issue: string }[] = [];
    if (subs.length === 0) {
      issues.push({
        memberName: member.display_name,
        issue: "No push subscription on any device",
      });
    } else {
      const stale = subs.every((s) => {
        if (!s.last_success_at) return s.failure_count >= 3;
        const age = Date.now() - new Date(s.last_success_at).getTime();
        return age > 3 * 24 * 60 * 60 * 1000 || s.failure_count >= 3;
      });
      if (stale) {
        issues.push({
          memberName: member.display_name,
          issue: "Push notifications look stale or failing",
        });
      }
    }
    if (member.last_seen_at) {
      const idle = Date.now() - new Date(member.last_seen_at).getTime();
      if (idle > 7 * 24 * 60 * 60 * 1000) {
        issues.push({
          memberName: member.display_name,
          issue: "Has not opened Vita in over a week",
        });
      }
    }
    return issues;
  });

  return (
    <main className="mx-auto min-h-full w-full max-w-6xl px-5 py-8">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <VitaLogo />
        <nav className="flex flex-wrap items-center gap-2">
          <Chip active>Overview</Chip>
          <Link href="/settings/reminders">
            <Chip>Reminders</Chip>
          </Link>
          <Link href="/settings/members">
            <Chip>Members</Chip>
          </Link>
          <Link href="/settings/notifications">
            <Chip>Notifications</Chip>
          </Link>
        </nav>
        <div className="flex items-center gap-2 text-muted">
          <Bell className="h-5 w-5" />
          <Link href="/settings/members" aria-label="Members">
            <Users className="h-5 w-5" />
          </Link>
          <Link href="/settings/notifications" aria-label="Settings">
            <Settings className="h-5 w-5" />
          </Link>
        </div>
      </header>

      <div className="mb-6">
        <h1 className="font-heading text-3xl font-bold">
          Good {greeting()}, {caregiver.display_name}
        </h1>
        <p className="mt-1 text-muted">
          {household?.name ?? "Household"} · Pairing code{" "}
          <span className="font-data font-medium text-ink">{household?.pairing_code}</span>
        </p>
      </div>

      <ReminderHealthPanel issues={healthIssues} missedCount={(missed ?? []).length} />

      <section className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {memberList.length === 0 ? (
          <Card className="md:col-span-2 xl:col-span-4">
            <p className="text-sm text-muted">
              No members yet.{" "}
              <Link href="/settings/members" className="text-primary underline">
                Add Mom or Dad
              </Link>{" "}
              to start tracking.
            </p>
          </Card>
        ) : (
          memberList.map((member) => {
            const g = glucoseList.filter((r) => r.profile_id === member.id);
            const b = bpList.filter((r) => r.profile_id === member.id);
            const latestG = g[0];
            const latestB = b[0];
            const series = g
              .slice(0, 12)
              .reverse()
              .map((r) => r.value_mgdl);
            const gStatus = latestG
              ? evaluateGlucose(latestG.value_mgdl, latestG.context, DEFAULT_TARGET_RANGES)
              : null;
            const bStatus = latestB
              ? evaluateBloodPressure(latestB.systolic, latestB.diastolic, DEFAULT_TARGET_RANGES)
              : null;

            return (
              <div key={member.id} className="contents">
                <MetricCard
                  label={`${member.display_name} · Glucose`}
                  value={latestG ? String(latestG.value_mgdl) : "—"}
                  unit="mg/dL"
                  series={series}
                  tone={
                    gStatus === "critical_high" || gStatus === "critical_low" || gStatus === "high"
                      ? "red"
                      : "green"
                  }
                  delta={gStatus ? statusLabel(gStatus) : undefined}
                  deltaPositive={gStatus === "in_range"}
                />
                <MetricCard
                  label={`${member.display_name} · BP`}
                  value={latestB ? `${latestB.systolic}/${latestB.diastolic}` : "—"}
                  unit="mmHg"
                  series={b
                    .slice(0, 12)
                    .reverse()
                    .map((r) => r.systolic)}
                  tone={
                    bStatus === "critical_high" || bStatus === "high" ? "red" : "green"
                  }
                  delta={bStatus ? statusLabel(bStatus) : undefined}
                  deltaPositive={bStatus === "in_range"}
                />
              </div>
            );
          })
        )}
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent timeline</CardTitle>
          </CardHeader>
          <div className="flex flex-col gap-3">
            {[...glucoseList.slice(0, 8), ...bpList.slice(0, 8)]
              .sort(
                (a, b) =>
                  new Date(b.measured_at).getTime() - new Date(a.measured_at).getTime(),
              )
              .slice(0, 10)
              .map((row) => {
                const member = memberList.find((m) => m.id === row.profile_id);
                const isGlucose = "value_mgdl" in row;
                return (
                  <div
                    key={row.id}
                    className="flex items-center justify-between border-b border-border pb-3 last:border-0"
                  >
                    <div>
                      <div className="font-medium">{member?.display_name ?? "Member"}</div>
                      <div className="text-xs text-muted">
                        {isGlucose ? "Glucose" : "Blood pressure"} ·{" "}
                        {new Date(row.measured_at).toLocaleString()}
                      </div>
                    </div>
                    <div className="font-data text-lg font-semibold">
                      {isGlucose
                        ? `${row.value_mgdl} mg/dL`
                        : `${row.systolic}/${row.diastolic}`}
                    </div>
                  </div>
                );
              })}
            {glucoseList.length + bpList.length === 0 ? (
              <p className="text-sm text-muted">Readings will appear here once logged.</p>
            ) : null}
          </div>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Weekly glucose consistency</CardTitle>
          </CardHeader>
          <DotGrid values={consistency} labels={weekDays} />
          <p className="mt-4 text-sm text-muted">
            Digest: {prefs?.digest_cadence ?? "daily"} · Critical alerts{" "}
            {prefs?.critical_alerts_enabled === false ? "off" : "on"}
          </p>
          {(missed ?? []).length > 0 ? (
            <div className="mt-4 rounded-xl bg-wash p-3 text-sm">
              <div className="font-medium text-ink">Missed reminders</div>
              <ul className="mt-2 space-y-1 text-muted">
                {(missed ?? []).slice(0, 5).map((m) => (
                  <li key={m.id}>
                    {new Date(m.due_at).toLocaleString()} · {m.kind}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </Card>
      </section>
    </main>
  );
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 18) return "afternoon";
  return "evening";
}
