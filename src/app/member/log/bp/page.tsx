"use client";

import Link from "next/link";
import { useActionState } from "react";
import { logBloodPressure, type LogState } from "@/app/member/log/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const initial: LogState = {};

export default function LogBpPage() {
  const [state, action, pending] = useActionState(logBloodPressure, initial);

  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col gap-6 px-5 py-8">
      <Link href="/member/home" className="text-sm text-primary">
        ← Back
      </Link>
      <h1 className="font-heading text-3xl font-bold">Blood pressure</h1>
      <Card>
        <form action={action} className="flex flex-col gap-5">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">Systolic</span>
              <input
                name="systolic"
                type="number"
                inputMode="numeric"
                required
                min={50}
                max={300}
                placeholder="120"
                className="font-data h-20 rounded-2xl border border-border bg-canvas px-3 text-center text-3xl outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
            <label className="flex flex-col gap-2">
              <span className="text-sm font-medium">Diastolic</span>
              <input
                name="diastolic"
                type="number"
                inputMode="numeric"
                required
                min={30}
                max={200}
                placeholder="80"
                className="font-data h-20 rounded-2xl border border-border bg-canvas px-3 text-center text-3xl outline-none focus:ring-2 focus:ring-accent"
              />
            </label>
          </div>
          <label className="flex flex-col gap-2 text-sm">
            <span className="font-medium">Pulse (optional)</span>
            <input
              name="pulse"
              type="number"
              inputMode="numeric"
              min={30}
              max={250}
              className="font-data h-14 rounded-xl border border-border bg-canvas px-3 text-center text-2xl outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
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
