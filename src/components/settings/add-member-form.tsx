"use client";

import { useActionState } from "react";
import { createMemberProfile, type MemberActionState } from "@/app/member/actions";
import { Button } from "@/components/ui/button";

const initial: MemberActionState = {};

export function AddMemberForm() {
  const [state, action, pending] = useActionState(createMemberProfile, initial);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Display name</span>
        <input
          name="displayName"
          required
          placeholder="Mom"
          className="h-12 rounded-xl border border-border bg-canvas px-3 outline-none focus:ring-2 focus:ring-accent"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">4-digit PIN</span>
        <input
          name="pin"
          required
          inputMode="numeric"
          pattern="\d{4}"
          maxLength={4}
          placeholder="••••"
          className="font-data h-12 rounded-xl border border-border bg-canvas px-3 tracking-[0.4em] outline-none focus:ring-2 focus:ring-accent"
        />
      </label>
      {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
      {!state.error && state && Object.keys(state).length === 0 ? null : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Adding…" : "Add member"}
      </Button>
    </form>
  );
}
