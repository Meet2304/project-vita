import Link from "next/link";
import { VitaLogo } from "@/components/brand/vita-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-lg flex-col justify-center gap-8 px-6 py-12">
      <VitaLogo />
      <div>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-ink">
          Track health together.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted">
          Caregivers manage the household. Parents pick their name and enter a PIN — no passwords,
          no friction.
        </p>
      </div>

      <Card className="flex flex-col gap-3">
        <Link href="/login" className="w-full">
          <Button className="w-full" size="lg">
            Caregiver sign in
          </Button>
        </Link>
        <Link href="/member" className="w-full">
          <Button className="w-full" variant="secondary" size="lg">
            I&apos;m a household member
          </Button>
        </Link>
      </Card>
    </main>
  );
}
