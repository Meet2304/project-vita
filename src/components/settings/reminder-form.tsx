"use client";

import { useActionState } from "react";
import {
  createReminderSchedule,
  type ReminderFormState,
} from "@/app/settings/reminders/actions";
import { Button } from "@/components/ui/button";

const initial: ReminderFormState = {};

export function ReminderForm({
  members,
}: {
  members: Array<{ id: string; display_name: string }>;
}) {
  const [state, action, pending] = useActionState(createReminderSchedule, initial);

  if (members.length === 0) {
    return <p className="text-sm text-muted">Add a household member first.</p>;
  }

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Member</span>
        <select
          name="profileId"
          required
          className="h-12 rounded-xl border border-border bg-canvas px-3 outline-none focus:ring-2 focus:ring-accent"
        >
          {members.map((m) => (
            <option key={m.id} value={m.id}>
              {m.display_name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Type</span>
        <select
          name="kind"
          className="h-12 rounded-xl border border-border bg-canvas px-3 outline-none focus:ring-2 focus:ring-accent"
        >
          <option value="glucose">Blood sugar</option>
          <option value="blood_pressure">Blood pressure</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Times (comma-separated HH:MM)</span>
        <input
          name="times"
          required
          placeholder="08:00,14:00,21:00"
          className="font-data h-12 rounded-xl border border-border bg-canvas px-3 outline-none focus:ring-2 focus:ring-accent"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Timezone</span>
        <input
          name="timezone"
          defaultValue="Asia/Kolkata"
          required
          className="h-12 rounded-xl border border-border bg-canvas px-3 outline-none focus:ring-2 focus:ring-accent"
        />
      </label>
      {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-primary">Schedule saved.</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save schedule"}
      </Button>
    </form>
  );
}
