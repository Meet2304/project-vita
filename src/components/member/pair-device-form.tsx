"use client";

import { useActionState } from "react";
import { pairDevice, type MemberActionState } from "@/app/member/actions";
import { Button } from "@/components/ui/button";

const initial: MemberActionState = {};

export function PairDeviceForm() {
  const [state, action, pending] = useActionState(pairDevice, initial);

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Pairing code</span>
        <input
          name="pairingCode"
          required
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          placeholder="ABCD1234"
          className="font-data h-14 rounded-xl border border-border bg-canvas px-3 text-center text-xl tracking-[0.3em] uppercase outline-none focus:ring-2 focus:ring-accent"
        />
      </label>
      {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
      <Button type="submit" size="xl" className="w-full" disabled={pending}>
        {pending ? "Pairing…" : "Pair device"}
      </Button>
    </form>
  );
}
