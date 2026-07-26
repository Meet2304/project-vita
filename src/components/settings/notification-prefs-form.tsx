"use client";

import { useActionState } from "react";
import {
  updateNotificationPrefs,
  type PrefsState,
} from "@/app/settings/notifications/actions";
import { Button } from "@/components/ui/button";
import type { Database } from "@/lib/supabase/database.types";

type Prefs = Database["public"]["Tables"]["notification_preferences"]["Row"];

const initial: PrefsState = {};

export function NotificationPrefsForm({
  profileId,
  prefs,
  showCaregiverEmail,
}: {
  profileId: string;
  prefs: Prefs | null;
  showCaregiverEmail: boolean;
}) {
  const [state, action, pending] = useActionState(updateNotificationPrefs, initial);

  return (
    <form action={action} className="grid gap-4 sm:grid-cols-2">
      <input type="hidden" name="profileId" value={profileId} />
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Push</span>
        <select
          name="pushEnabled"
          defaultValue={prefs?.push_enabled === false ? "off" : "on"}
          className="h-11 rounded-xl border border-border bg-canvas px-3"
        >
          <option value="on">On</option>
          <option value="off">Off</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Email</span>
        <select
          name="emailEnabled"
          defaultValue={prefs?.email_enabled === false ? "off" : "on"}
          className="h-11 rounded-xl border border-border bg-canvas px-3"
        >
          <option value="on">On</option>
          <option value="off">Off</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Digest</span>
        <select
          name="digestCadence"
          defaultValue={prefs?.digest_cadence ?? "daily"}
          className="h-11 rounded-xl border border-border bg-canvas px-3"
        >
          <option value="none">None</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Critical alerts</span>
        <select
          name="criticalAlertsEnabled"
          defaultValue={prefs?.critical_alerts_enabled === false ? "off" : "on"}
          className="h-11 rounded-xl border border-border bg-canvas px-3"
        >
          <option value="on">On</option>
          <option value="off">Off</option>
        </select>
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Quiet hours start</span>
        <input
          type="time"
          name="quietHoursStart"
          defaultValue={prefs?.quiet_hours_start?.slice(0, 5) ?? ""}
          className="h-11 rounded-xl border border-border bg-canvas px-3"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="font-medium">Quiet hours end</span>
        <input
          type="time"
          name="quietHoursEnd"
          defaultValue={prefs?.quiet_hours_end?.slice(0, 5) ?? ""}
          className="h-11 rounded-xl border border-border bg-canvas px-3"
        />
      </label>
      {showCaregiverEmail ? (
        <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
          <span className="font-medium">Alert email</span>
          <input
            type="email"
            name="caregiverAlertEmail"
            defaultValue={prefs?.caregiver_alert_email ?? ""}
            className="h-11 rounded-xl border border-border bg-canvas px-3"
          />
        </label>
      ) : null}
      {state.error ? <p className="text-sm text-danger sm:col-span-2">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-primary sm:col-span-2">Saved.</p> : null}
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save preferences"}
        </Button>
      </div>
    </form>
  );
}
