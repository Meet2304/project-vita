import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { AddMemberForm } from "@/components/settings/add-member-form";
import { requireCaregiver } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function MembersSettingsPage() {
  let caregiver;
  try {
    caregiver = await requireCaregiver();
  } catch {
    redirect("/login");
  }

  const supabase = await createClient();
  const [{ data: household }, { data: members }] = await Promise.all([
    supabase.from("households").select("*").eq("id", caregiver.household_id).single(),
    supabase
      .from("profiles")
      .select("*")
      .eq("household_id", caregiver.household_id)
      .eq("role", "member")
      .order("display_name"),
  ]);

  return (
    <main className="mx-auto flex min-h-full w-full max-w-2xl flex-col gap-6 px-5 py-8">
      <Link href="/dashboard" className="text-sm text-primary">
        ← Dashboard
      </Link>
      <div>
        <h1 className="font-heading text-3xl font-bold">Household members</h1>
        <p className="mt-2 text-sm text-muted">
          Pairing code for family devices:{" "}
          <span className="font-data text-base font-semibold text-ink">
            {household?.pairing_code}
          </span>
        </p>
      </div>

      <Card>
        <h2 className="font-heading text-lg font-semibold">Members</h2>
        <ul className="mt-4 space-y-3">
          {(members ?? []).map((m) => (
            <li key={m.id} className="flex items-center gap-3">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full font-semibold"
                style={{ backgroundColor: m.avatar_color }}
              >
                {m.display_name.slice(0, 1)}
              </span>
              <div>
                <div className="font-medium">{m.display_name}</div>
                <div className="text-xs text-muted">PIN sign-in enabled</div>
              </div>
            </li>
          ))}
          {(members ?? []).length === 0 ? (
            <li className="text-sm text-muted">No members yet.</li>
          ) : null}
        </ul>
      </Card>

      <Card>
        <h2 className="mb-4 font-heading text-lg font-semibold">Add member</h2>
        <AddMemberForm />
      </Card>
    </main>
  );
}
