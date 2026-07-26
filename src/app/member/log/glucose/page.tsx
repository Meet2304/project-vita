"use client";

import Link from "next/link";
import { useActionState } from "react";
import { logGlucose, type LogState } from "@/app/member/log/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { useState } from "react";

const contexts = [
  { id: "fasting", label: "Fasting" },
  { id: "pre_meal", label: "Before meal" },
  { id: "post_meal", label: "After meal" },
  { id: "bedtime", label: "Bedtime" },
  { id: "random", label: "Other" },
] as const;

const initial: LogState = {};

export default function LogGlucosePage() {
  const [context, setContext] = useState<(typeof contexts)[number]["id"]>("fasting");
  const [state, action, pending] = useActionState(logGlucose, initial);

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col gap-6 px-5 py-8">
      <Link href="/member/home" className="text-sm text-primary">
        ← Back
      </Link>
      <h1 className="font-heading text-3xl font-bold">Blood sugar</h1>
      <Card>
        <form action={action} className="flex flex-col gap-5">
          <input type="hidden" name="context" value={context} />
          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium">Reading (mg/dL)</span>
            <input
              name="value"
              type="number"
              inputMode="numeric"
              required
              min={20}
              max={600}
              placeholder="118"
              className="font-data h-20 rounded-2xl border border-border bg-canvas px-4 text-center text-4xl outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {contexts.map((c) => (
              <Chip key={c.id} active={context === c.id} onClick={() => setContext(c.id)}>
                {c.label}
              </Chip>
            ))}
          </div>
          <label className="flex flex-col gap-2 text-sm">
            <span className="font-medium">Note (optional)</span>
            <input
              name="note"
              className="h-12 rounded-xl border border-border bg-canvas px-3 outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
          <Button type="submit" size="xl" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Save reading"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
