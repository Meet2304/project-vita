import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { ReminderForm } from "@/components/settings/reminder-form";
import { requireCaregiver } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function RemindersSettingsPage() {
  let caregiver;
  try {
    caregiver = await requireCaregiver();
  } catch {
    redirect("/login");
  }

  const supabase = await createClient();
  const [{ data: members }, { data: schedules }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, display_name")
      .eq("household_id", caregiver.household_id)
      .eq("role", "member")
      .order("display_name"),
    supabase
      .from("reminder_schedules")
      .select("*")
      .eq("household_id", caregiver.household_id)
      .order("created_at", { ascending: false }),
  ]);

  const memberNameById = new Map((members ?? []).map((m) => [m.id, m.display_name]));

  return (
    <main className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-6 px-5 py-8">
      <Link href="/dashboard" className="text-sm text-primary">
        ← Dashboard
      </Link>
      <div>
        <h1 className="font-heading text-3xl font-bold">Reminders</h1>
        <p className="mt-2 text-sm text-muted">
          Control how often each person should check blood sugar or blood pressure. Vita pushes
          first, then emails if they miss the window.
        </p>
      </div>

      <Card>
        <h2 className="mb-4 font-heading text-lg font-semibold">Active schedules</h2>
        <ul className="space-y-3">
          {(schedules ?? []).map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between rounded-xl bg-canvas px-3 py-3 text-sm"
            >
              <div>
                <div className="font-medium">
                  {memberNameById.get(s.profile_id) ?? "Member"} ·{" "}
                  {s.kind === "glucose" ? "Blood sugar" : "Blood pressure"}
                </div>
                <div className="font-data text-muted">
                  {(s.times_of_day ?? []).map((t) => t.slice(0, 5)).join(", ")} · {s.timezone}
                </div>
              </div>
              <span
                className={
                  s.active
                    ? "rounded-full bg-accent px-2 py-0.5 text-xs"
                    : "rounded-full bg-wash px-2 py-0.5 text-xs text-muted"
                }
              >
                {s.active ? "Active" : "Paused"}
              </span>
            </li>
          ))}
          {(schedules ?? []).length === 0 ? (
            <li className="text-sm text-muted">No schedules yet.</li>
          ) : null}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-4 font-heading text-lg font-semibold">Add schedule</h2>
        <ReminderForm members={members ?? []} />
      </Card>
    </main>
  );
}
