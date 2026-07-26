-- Project Vita initial schema + RLS

create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users (id) on delete cascade,
  pairing_code text not null unique,
  created_at timestamptz not null default now()
);

create index households_owner_id_idx on public.households (owner_id);

create type public.profile_role as enum ('caregiver', 'member');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  display_name text not null,
  role public.profile_role not null,
  avatar_color text not null default '#8BCF8A',
  date_of_birth date,
  email text,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

create index profiles_household_id_idx on public.profiles (household_id);
create index profiles_role_idx on public.profiles (role);

create table public.member_credentials (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  pin_hash text not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

create type public.glucose_context as enum (
  'fasting',
  'pre_meal',
  'post_meal',
  'bedtime',
  'random'
);

create table public.glucose_readings (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  value_mgdl integer not null check (value_mgdl > 0 and value_mgdl < 1000),
  context public.glucose_context not null default 'random',
  measured_at timestamptz not null default now(),
  note text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index glucose_readings_household_id_idx on public.glucose_readings (household_id);
create index glucose_readings_profile_measured_idx
  on public.glucose_readings (profile_id, measured_at desc);

create type public.bp_arm as enum ('left', 'right');
create type public.bp_position as enum ('sitting', 'standing', 'lying');

create table public.bp_readings (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  systolic integer not null check (systolic > 0 and systolic < 400),
  diastolic integer not null check (diastolic > 0 and diastolic < 300),
  pulse integer check (pulse is null or (pulse > 0 and pulse < 300)),
  arm public.bp_arm,
  position public.bp_position,
  measured_at timestamptz not null default now(),
  note text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index bp_readings_household_id_idx on public.bp_readings (household_id);
create index bp_readings_profile_measured_idx
  on public.bp_readings (profile_id, measured_at desc);

create table public.target_ranges (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  glucose_fasting_min integer not null default 70,
  glucose_fasting_max integer not null default 130,
  glucose_post_meal_max integer not null default 180,
  glucose_critical_low integer not null default 54,
  glucose_critical_high integer not null default 300,
  bp_systolic_max integer not null default 140,
  bp_diastolic_max integer not null default 90,
  bp_critical_systolic integer not null default 180,
  bp_critical_diastolic integer not null default 120,
  updated_at timestamptz not null default now()
);

create type public.reminder_kind as enum ('glucose', 'blood_pressure');

create table public.reminder_schedules (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind public.reminder_kind not null,
  times_of_day time[] not null,
  days_of_week smallint[] not null default array[0,1,2,3,4,5,6],
  timezone text not null default 'Asia/Kolkata',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index reminder_schedules_household_id_idx on public.reminder_schedules (household_id);
create index reminder_schedules_profile_id_idx on public.reminder_schedules (profile_id);

create type public.reminder_status as enum (
  'pending',
  'notified',
  'completed',
  'missed',
  'cancelled'
);

create table public.reminder_instances (
  id uuid primary key default gen_random_uuid(),
  schedule_id uuid not null references public.reminder_schedules (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind public.reminder_kind not null,
  due_at timestamptz not null,
  status public.reminder_status not null default 'pending',
  follow_up_email_id text,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (schedule_id, due_at)
);

create index reminder_instances_due_status_idx
  on public.reminder_instances (status, due_at);
create index reminder_instances_profile_due_idx
  on public.reminder_instances (profile_id, due_at desc);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  last_success_at timestamptz,
  failure_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (profile_id, endpoint)
);

create index push_subscriptions_profile_id_idx on public.push_subscriptions (profile_id);

create type public.digest_cadence as enum ('none', 'daily', 'weekly');

create table public.notification_preferences (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  push_enabled boolean not null default true,
  email_enabled boolean not null default true,
  quiet_hours_start time,
  quiet_hours_end time,
  digest_cadence public.digest_cadence not null default 'daily',
  critical_alerts_enabled boolean not null default true,
  caregiver_alert_email text,
  updated_at timestamptz not null default now()
);

create type public.notification_channel as enum ('push', 'email');
create type public.notification_status as enum (
  'queued',
  'sent',
  'delivered',
  'failed',
  'cancelled',
  'suppressed'
);

create table public.notification_log (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references public.households (id) on delete set null,
  profile_id uuid references public.profiles (id) on delete set null,
  channel public.notification_channel not null,
  kind text not null,
  provider_message_id text,
  idempotency_key text not null unique,
  status public.notification_status not null default 'queued',
  payload jsonb not null default '{}'::jsonb,
  error text,
  created_at timestamptz not null default now()
);

create index notification_log_profile_created_idx
  on public.notification_log (profile_id, created_at desc);

create table public.email_suppressions (
  email text primary key,
  reason text not null,
  origin text not null,
  source_id text,
  created_at timestamptz not null default now()
);

create or replace view public.reading_timeline
with (security_invoker = true)
as
  select
    g.id,
    g.household_id,
    g.profile_id,
    'glucose'::text as kind,
    g.measured_at,
    jsonb_build_object(
      'value_mgdl', g.value_mgdl,
      'context', g.context,
      'note', g.note
    ) as data,
    g.created_at
  from public.glucose_readings g
  union all
  select
    b.id,
    b.household_id,
    b.profile_id,
    'blood_pressure'::text as kind,
    b.measured_at,
    jsonb_build_object(
      'systolic', b.systolic,
      'diastolic', b.diastolic,
      'pulse', b.pulse,
      'arm', b.arm,
      'position', b.position,
      'note', b.note
    ) as data,
    b.created_at
  from public.bp_readings b;

-- ---------------------------------------------------------------------------
-- Helpers (private, security definer)
-- ---------------------------------------------------------------------------

create or replace function private.user_household_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select household_id
  from public.profiles
  where id = (select auth.uid())
$$;

revoke all on function private.user_household_id() from public, anon;
grant execute on function private.user_household_id() to authenticated, service_role;

create or replace function private.user_role()
returns public.profile_role
language sql
stable
security definer
set search_path = ''
as $$
  select role
  from public.profiles
  where id = (select auth.uid())
$$;

revoke all on function private.user_role() from public, anon;
grant execute on function private.user_role() to authenticated, service_role;

create or replace function private.is_caregiver()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'caregiver'
  )
$$;

revoke all on function private.is_caregiver() from public, anon;
grant execute on function private.is_caregiver() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.households enable row level security;
alter table public.profiles enable row level security;
alter table public.member_credentials enable row level security;
alter table public.glucose_readings enable row level security;
alter table public.bp_readings enable row level security;
alter table public.target_ranges enable row level security;
alter table public.reminder_schedules enable row level security;
alter table public.reminder_instances enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notification_log enable row level security;
alter table public.email_suppressions enable row level security;

-- member_credentials: deny all via RLS (service role bypasses)
create policy "No direct access to member credentials"
  on public.member_credentials
  for all
  to authenticated
  using (false)
  with check (false);

create policy "Household members can read household"
  on public.households for select
  to authenticated
  using (id = (select private.user_household_id()));

create policy "Caregivers can update household"
  on public.households for update
  to authenticated
  using (
    id = (select private.user_household_id())
    and (select private.is_caregiver())
  )
  with check (
    id = (select private.user_household_id())
    and (select private.is_caregiver())
  );

create policy "Authenticated users can create household they own"
  on public.households for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Household members can read profiles"
  on public.profiles for select
  to authenticated
  using (household_id = (select private.user_household_id()));

create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Caregivers can insert member profiles"
  on public.profiles for insert
  to authenticated
  with check (
    household_id = (select private.user_household_id())
    and (
      id = (select auth.uid())
      or (select private.is_caregiver())
    )
  );

create policy "Household members can read glucose"
  on public.glucose_readings for select
  to authenticated
  using (household_id = (select private.user_household_id()));

create policy "Household members can insert glucose"
  on public.glucose_readings for insert
  to authenticated
  with check (
    household_id = (select private.user_household_id())
    and (
      profile_id = (select auth.uid())
      or (select private.is_caregiver())
    )
  );

create policy "Caregivers can update glucose"
  on public.glucose_readings for update
  to authenticated
  using (
    household_id = (select private.user_household_id())
    and (select private.is_caregiver())
  )
  with check (
    household_id = (select private.user_household_id())
    and (select private.is_caregiver())
  );

create policy "Household members can read bp"
  on public.bp_readings for select
  to authenticated
  using (household_id = (select private.user_household_id()));

create policy "Household members can insert bp"
  on public.bp_readings for insert
  to authenticated
  with check (
    household_id = (select private.user_household_id())
    and (
      profile_id = (select auth.uid())
      or (select private.is_caregiver())
    )
  );

create policy "Caregivers can update bp"
  on public.bp_readings for update
  to authenticated
  using (
    household_id = (select private.user_household_id())
    and (select private.is_caregiver())
  )
  with check (
    household_id = (select private.user_household_id())
    and (select private.is_caregiver())
  );

create policy "Household members can read target ranges"
  on public.target_ranges for select
  to authenticated
  using (
    profile_id in (
      select id from public.profiles
      where household_id = (select private.user_household_id())
    )
  );

create policy "Caregivers can manage target ranges"
  on public.target_ranges for all
  to authenticated
  using (
    (select private.is_caregiver())
    and profile_id in (
      select id from public.profiles
      where household_id = (select private.user_household_id())
    )
  )
  with check (
    (select private.is_caregiver())
    and profile_id in (
      select id from public.profiles
      where household_id = (select private.user_household_id())
    )
  );

create policy "Household members can read reminder schedules"
  on public.reminder_schedules for select
  to authenticated
  using (household_id = (select private.user_household_id()));

create policy "Caregivers can manage reminder schedules"
  on public.reminder_schedules for all
  to authenticated
  using (
    household_id = (select private.user_household_id())
    and (select private.is_caregiver())
  )
  with check (
    household_id = (select private.user_household_id())
    and (select private.is_caregiver())
  );

create policy "Household members can read reminder instances"
  on public.reminder_instances for select
  to authenticated
  using (household_id = (select private.user_household_id()));

create policy "Caregivers can manage reminder instances"
  on public.reminder_instances for all
  to authenticated
  using (
    household_id = (select private.user_household_id())
    and (select private.is_caregiver())
  )
  with check (
    household_id = (select private.user_household_id())
    and (select private.is_caregiver())
  );

create policy "Users manage own push subscriptions"
  on public.push_subscriptions for all
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

create policy "Caregivers can read household push subscriptions"
  on public.push_subscriptions for select
  to authenticated
  using (
    (select private.is_caregiver())
    and profile_id in (
      select id from public.profiles
      where household_id = (select private.user_household_id())
    )
  );

create policy "Users manage own notification preferences"
  on public.notification_preferences for all
  to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid()));

create policy "Caregivers manage household notification preferences"
  on public.notification_preferences for all
  to authenticated
  using (
    (select private.is_caregiver())
    and profile_id in (
      select id from public.profiles
      where household_id = (select private.user_household_id())
    )
  )
  with check (
    (select private.is_caregiver())
    and profile_id in (
      select id from public.profiles
      where household_id = (select private.user_household_id())
    )
  );

create policy "Caregivers can read notification log"
  on public.notification_log for select
  to authenticated
  using (
    household_id = (select private.user_household_id())
    and (select private.is_caregiver())
  );

-- email_suppressions: service role only (no policies for authenticated)

grant usage on schema public to anon, authenticated, service_role;
grant all on all tables in schema public to service_role;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on public.reading_timeline to authenticated, service_role;
