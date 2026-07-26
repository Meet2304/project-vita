"use client";

import { useActionState, useState } from "react";
import { verifyMemberPin, type MemberActionState } from "@/app/member/actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Member = {
  id: string;
  display_name: string;
  avatar_color: string;
};

const initial: MemberActionState = {};

export function ProfilePicker({ members }: { members: Member[] }) {
  const [selected, setSelected] = useState<Member | null>(null);
  const [pin, setPin] = useState("");
  const [state, action, pending] = useActionState(verifyMemberPin, initial);

  if (members.length === 0) {
    return (
      <Card>
        <p className="text-sm text-muted">
          No household members yet. Ask your caregiver to add profiles in the dashboard.
        </p>
      </Card>
    );
  }

  if (!selected) {
    return (
      <div className="grid gap-3">
        {members.map((member) => (
          <button
            key={member.id}
            type="button"
            onClick={() => setSelected(member)}
            className="flex items-center gap-4 rounded-[var(--radius-card)] border border-border bg-surface p-4 text-left shadow-sm transition hover:bg-wash"
          >
            <span
              className="flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold text-ink"
              style={{ backgroundColor: member.avatar_color }}
            >
              {member.display_name.slice(0, 1).toUpperCase()}
            </span>
            <span className="font-heading text-xl font-semibold">{member.display_name}</span>
          </button>
        ))}
      </div>
    );
  }

  function press(digit: string) {
    if (pin.length >= 4) return;
    setPin((p) => p + digit);
  }

  function backspace() {
    setPin((p) => p.slice(0, -1));
  }

  return (
    <Card className="flex flex-col gap-5">
      <button
        type="button"
        className="text-left text-sm text-primary"
        onClick={() => {
          setSelected(null);
          setPin("");
        }}
      >
        ← Not {selected.display_name}?
      </button>
      <div className="text-center">
        <div
          className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full text-xl font-bold"
          style={{ backgroundColor: selected.avatar_color }}
        >
          {selected.display_name.slice(0, 1).toUpperCase()}
        </div>
        <h2 className="font-heading text-xl font-semibold">{selected.display_name}</h2>
        <p className="mt-1 text-sm text-muted">Enter your 4-digit PIN</p>
      </div>

      <div className="flex justify-center gap-3">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className={cn(
              "h-3.5 w-3.5 rounded-full",
              pin.length > i ? "bg-primary" : "bg-wash ring-1 ring-border",
            )}
          />
        ))}
      </div>

      <div className="grid grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((key) => {
          if (key === "") return <div key="empty" />;
          if (key === "⌫") {
            return (
              <button
                key={key}
                type="button"
                onClick={backspace}
                className="h-16 rounded-2xl bg-wash text-lg font-medium"
              >
                ⌫
              </button>
            );
          }
          return (
            <button
              key={key}
              type="button"
              onClick={() => press(key)}
              className="font-data h-16 rounded-2xl bg-canvas text-2xl font-semibold ring-1 ring-border"
            >
              {key}
            </button>
          );
        })}
      </div>

      <form action={action}>
        <input type="hidden" name="profileId" value={selected.id} />
        <input type="hidden" name="pin" value={pin} />
        {state.error ? <p className="mb-3 text-center text-sm text-danger">{state.error}</p> : null}
        <Button type="submit" size="xl" className="w-full" disabled={pending || pin.length !== 4}>
          {pending ? "Checking…" : "Continue"}
        </Button>
      </form>
    </Card>
  );
}
