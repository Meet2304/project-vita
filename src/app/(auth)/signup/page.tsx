"use client";

import Link from "next/link";
import { useActionState } from "react";
import { VitaLogo } from "@/components/brand/vita-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { signup, type SignupState } from "./actions";

const initial: SignupState = {};

export default function SignupPage() {
  const [state, action, pending] = useActionState(signup, initial);

  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-col justify-center gap-8 px-6 py-12">
      <VitaLogo />
      <div>
        <h1 className="font-heading text-2xl font-bold">Create your household</h1>
        <p className="mt-2 text-sm text-muted">
          You&apos;ll be the caregiver. Add Mom and Dad next, with simple PIN access.
        </p>
      </div>
      <Card>
        <form action={action} className="flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Your name</span>
            <input
              name="name"
              required
              className="h-12 rounded-xl border border-border bg-canvas px-3 outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Household name</span>
            <input
              name="householdName"
              required
              placeholder="Bhatt family"
              className="h-12 rounded-xl border border-border bg-canvas px-3 outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Email</span>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="h-12 rounded-xl border border-border bg-canvas px-3 outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Password</span>
            <input
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              className="h-12 rounded-xl border border-border bg-canvas px-3 outline-none focus:ring-2 focus:ring-accent"
            />
          </label>
          {state.error ? <p className="text-sm text-danger">{state.error}</p> : null}
          <Button type="submit" size="lg" disabled={pending} className="w-full">
            {pending ? "Creating…" : "Create account"}
          </Button>
        </form>
      </Card>
      <p className="text-sm text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary underline-offset-2 hover:underline">
          Sign in
        </Link>
      </p>
    </main>
  );
}
