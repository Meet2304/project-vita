# Project Vita

Household health monitoring for blood glucose and blood pressure. Caregivers manage profiles and reminders; household members sign in with a simple 4-digit PIN on a paired device.

## Stack

- **Next.js 16** (App Router, Turbopack)
- **Supabase** (Postgres, Auth, RLS, `pg_cron`)
- **Web Push** (PWA notifications) + **Resend** (email escalation)
- **Tailwind CSS v4** with the Vita design system

## Getting started

```bash
npm install
cp .env.example .env.local
# Fill in Supabase, VAPID, Resend, and secrets
npx supabase db push   # after linking a Supabase project
npm run dev
```

### Supabase project note

This repo includes migrations under `supabase/migrations`. Creating a new free Supabase project may fail if your org already hit the free-project limit — pause an unused project or upgrade, then:

```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

Set vault secrets for cron dispatch (production):

```sql
select vault.create_secret('https://your-app.vercel.app', 'vita_app_url');
select vault.create_secret('your-cron-shared-secret', 'vita_cron_secret');
```

Then re-run the cron migration or schedule `POST /api/cron/reminders` every 5 minutes with `Authorization: Bearer $CRON_SHARED_SECRET`.

### Useful scripts

| Script | Purpose |
|--------|---------|
| `npm run dev` | Local Next.js development |
| `npm run build` | Production build |
| `npm run lint` / `typecheck` | Quality checks |
| `npm run email:dev` | Preview React Email templates |

## Surfaces

1. **Member** — phone-first: pick a profile, enter PIN, log a reading.
2. **Caregiver** — dashboard with trends, out-of-range flags, reminder config, and notification health.

## Design principles

Clear & direct · Data with purpose · Subtle & focused · Progress always

## License

Private — Meet Bhatt / Ad Astra.
