import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { NotificationPrefsForm } from "@/components/settings/notification-prefs-form";
import { PushManager } from "@/components/push/push-manager";
import { requireCaregiver } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function NotificationsSettingsPage() {
  let caregiver;
  try {
    caregiver = await requireCaregiver();
  } catch {
    redirect("/login");
  }

  const supabase = await createClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, display_name, role")
    .eq("household_id", caregiver.household_id)
    .order("display_name");

  const ids = (profiles ?? []).map((p) => p.id);
  const { data: prefs } = await supabase
    .from("notification_preferences")
    .select("*")
    .in("profile_id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);

  const prefsById = new Map((prefs ?? []).map((p) => [p.profile_id, p]));

  return (
    <main className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-6 px-5 py-8">
      <Link href="/dashboard" className="text-sm text-primary">
        ← Dashboard
      </Link>
      <div>
        <h1 className="font-heading text-3xl font-bold">Notifications</h1>
        <p className="mt-2 text-sm text-muted">
          Push is immediate; email is the reliable backstop — especially on iPhone.
        </p>
      </div>

      <Card>
        <h2 className="mb-3 font-heading text-lg font-semibold">This device</h2>
        <PushManager />
      </Card>

      {(profiles ?? []).map((profile) => (
        <Card key={profile.id}>
          <h2 className="mb-4 font-heading text-lg font-semibold">
            {profile.display_name}{" "}
            <span className="text-sm font-normal text-muted">({profile.role})</span>
          </h2>
          <NotificationPrefsForm
            profileId={profile.id}
            prefs={prefsById.get(profile.id) ?? null}
            showCaregiverEmail={profile.role === "caregiver"}
          />
        </Card>
      ))}
    </main>
  );
}
