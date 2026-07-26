import { addHours } from "date-fns";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/database.types";
import {
  dispatchReminder,
  markMissedAndAlertCaregiver,
  missedGraceMs,
} from "@/lib/notifications/dispatch";

type ReminderSchedule = Database["public"]["Tables"]["reminder_schedules"]["Row"];

function authorizeCron(request: Request): boolean {
  const secret = process.env.CRON_SHARED_SECRET;
  if (!secret) return false;

  const auth = request.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return false;

  return auth.slice("Bearer ".length) === secret;
}

function parseTimeParts(time: string): { hour: number; minute: number; second: number } {
  const [hourStr, minuteStr, secondStr] = time.split(":");
  return {
    hour: Number(hourStr ?? 0),
    minute: Number(minuteStr ?? 0),
    second: Number(secondStr ?? 0),
  };
}

function getZonedParts(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const parts = Object.fromEntries(
    formatter.formatToParts(date).filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
  );

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    weekday: weekdayMap[parts.weekday ?? "Sun"] ?? 0,
  };
}

function zonedLocalToUtc(
  local: { year: number; month: number; day: number; hour: number; minute: number; second: number },
  timeZone: string,
): Date {
  const utcGuess = Date.UTC(local.year, local.month - 1, local.day, local.hour, local.minute, local.second);

  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  const offsetAt = (ms: number) => {
    const d = new Date(ms);
    const parts = Object.fromEntries(
      formatter.formatToParts(d).filter((part) => part.type !== "literal").map((part) => [part.type, part.value]),
    );
    const asUtc = Date.UTC(
      Number(parts.year),
      Number(parts.month) - 1,
      Number(parts.day),
      Number(parts.hour),
      Number(parts.minute),
      Number(parts.second),
    );
    return asUtc - ms;
  };

  let ms = utcGuess;
  for (let i = 0; i < 3; i += 1) {
    ms = utcGuess - offsetAt(utcGuess);
  }

  return new Date(ms);
}

function addDaysToLocalDate(local: { year: number; month: number; day: number }, days: number) {
  const d = new Date(Date.UTC(local.year, local.month - 1, local.day + days));
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  };
}

function collectUpcomingDueTimes(schedule: ReminderSchedule, now: Date, horizonHours: number): Date[] {
  const dueTimes: Date[] = [];
  const horizonEnd = addHours(now, horizonHours);
  const baseLocal = getZonedParts(now, schedule.timezone);

  for (let dayOffset = 0; dayOffset <= 1; dayOffset += 1) {
    const localDate = addDaysToLocalDate(baseLocal, dayOffset);
    const weekday = getZonedParts(
      zonedLocalToUtc({ ...localDate, hour: 12, minute: 0, second: 0 }, schedule.timezone),
      schedule.timezone,
    ).weekday;

    if (!schedule.days_of_week.includes(weekday)) continue;

    for (const time of schedule.times_of_day) {
      const { hour, minute, second } = parseTimeParts(time);
      const dueAt = zonedLocalToUtc({ ...localDate, hour, minute, second }, schedule.timezone);

      if (dueAt >= now && dueAt <= horizonEnd) {
        dueTimes.push(dueAt);
      }
    }
  }

  return dueTimes;
}

async function materializeUpcomingInstances(): Promise<number> {
  const admin = createAdminClient();
  const now = new Date();

  const { data: schedules, error } = await admin
    .from("reminder_schedules")
    .select("*")
    .eq("active", true);

  if (error) throw new Error(error.message);
  if (!schedules?.length) return 0;

  let upserted = 0;

  for (const schedule of schedules) {
    const dueTimes = collectUpcomingDueTimes(schedule, now, 24);

    for (const dueAt of dueTimes) {
      const { error: upsertError } = await admin.from("reminder_instances").upsert(
        {
          schedule_id: schedule.id,
          household_id: schedule.household_id,
          profile_id: schedule.profile_id,
          kind: schedule.kind,
          due_at: dueAt.toISOString(),
          status: "pending",
        },
        { onConflict: "schedule_id,due_at", ignoreDuplicates: true },
      );

      if (!upsertError) upserted += 1;
    }
  }

  return upserted;
}

async function dispatchDueReminders(): Promise<number> {
  const admin = createAdminClient();
  const nowIso = new Date().toISOString();

  const { data: dueInstances, error } = await admin
    .from("reminder_instances")
    .select("id")
    .eq("status", "pending")
    .lte("due_at", nowIso)
    .order("due_at", { ascending: true })
    .limit(100);

  if (error) throw new Error(error.message);
  if (!dueInstances?.length) return 0;

  let dispatched = 0;
  for (const row of dueInstances) {
    await dispatchReminder(row.id);
    dispatched += 1;
  }

  return dispatched;
}

async function processMissedReminders(): Promise<number> {
  const admin = createAdminClient();
  const cutoff = new Date(Date.now() - missedGraceMs()).toISOString();

  const { data: stale, error } = await admin
    .from("reminder_instances")
    .select("id")
    .in("status", ["pending", "notified"])
    .is("completed_at", null)
    .lte("due_at", cutoff)
    .limit(100);

  if (error) throw new Error(error.message);
  if (!stale?.length) return 0;

  let marked = 0;
  for (const row of stale) {
    await markMissedAndAlertCaregiver(row.id);
    marked += 1;
  }

  return marked;
}

export async function POST(request: Request) {
  if (!authorizeCron(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const materialized = await materializeUpcomingInstances();
    const dispatched = await dispatchDueReminders();
    const missed = await processMissedReminders();

    return NextResponse.json({
      ok: true,
      materialized,
      dispatched,
      missed,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Cron failed";
    console.error("Reminder cron error", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
