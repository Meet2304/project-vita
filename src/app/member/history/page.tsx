import Link from "next/link";
import { redirect } from "next/navigation";
import { Card } from "@/components/ui/card";
import { requireMember } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function MemberHistoryPage() {
  let profile;
  try {
    profile = await requireMember();
  } catch {
    redirect("/member");
  }

  const supabase = await createClient();
  const { data: timeline } = await supabase
    .from("reading_timeline")
    .select("*")
    .eq("profile_id", profile.id)
    .order("measured_at", { ascending: false })
    .limit(40);

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col gap-6 px-5 py-8">
      <Link href="/member/home" className="text-sm text-primary">
        ← Back
      </Link>
      <h1 className="font-heading text-3xl font-bold">History</h1>
      <div className="flex flex-col gap-3">
        {(timeline ?? []).length === 0 ? (
          <Card>
            <p className="text-sm text-muted">No readings yet.</p>
          </Card>
        ) : (
          (timeline ?? []).map((row) => {
            const data = row.data as Record<string, unknown>;
            const when = new Date(row.measured_at).toLocaleString();
            if (row.kind === "glucose") {
              return (
                <Card key={row.id} className="p-4">
                  <div className="text-xs uppercase tracking-wide text-muted">Blood sugar</div>
                  <div className="font-data mt-1 text-2xl font-semibold">
                    {String(data.value_mgdl)}{" "}
                    <span className="text-sm font-normal text-muted">mg/dL</span>
                  </div>
                  <div className="mt-1 text-sm text-muted">
                    {String(data.context)} · {when}
                  </div>
                </Card>
              );
            }
            return (
              <Card key={row.id} className="p-4">
                <div className="text-xs uppercase tracking-wide text-muted">Blood pressure</div>
                <div className="font-data mt-1 text-2xl font-semibold">
                  {String(data.systolic)}/{String(data.diastolic)}{" "}
                  <span className="text-sm font-normal text-muted">mmHg</span>
                </div>
                <div className="mt-1 text-sm text-muted">{when}</div>
              </Card>
            );
          })
        )}
      </div>
    </main>
  );
}
