export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type ProfileRole = "caregiver" | "member";
export type GlucoseContext = "fasting" | "pre_meal" | "post_meal" | "bedtime" | "random";
export type ReminderKind = "glucose" | "blood_pressure";
export type ReminderStatus = "pending" | "notified" | "completed" | "missed" | "cancelled";
export type DigestCadence = "none" | "daily" | "weekly";
export type NotificationChannel = "push" | "email";
export type NotificationStatus =
  | "queued"
  | "sent"
  | "delivered"
  | "failed"
  | "cancelled"
  | "suppressed";

export interface Database {
  public: {
    Tables: {
      households: {
        Row: {
          id: string;
          name: string;
          owner_id: string;
          pairing_code: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          owner_id: string;
          pairing_code: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["households"]["Insert"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          household_id: string;
          display_name: string;
          role: ProfileRole;
          avatar_color: string;
          date_of_birth: string | null;
          email: string | null;
          last_seen_at: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          household_id: string;
          display_name: string;
          role: ProfileRole;
          avatar_color?: string;
          date_of_birth?: string | null;
          email?: string | null;
          last_seen_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      member_credentials: {
        Row: {
          profile_id: string;
          pin_hash: string;
          failed_attempts: number;
          locked_until: string | null;
          updated_at: string;
        };
        Insert: {
          profile_id: string;
          pin_hash: string;
          failed_attempts?: number;
          locked_until?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["member_credentials"]["Insert"]>;
        Relationships: [];
      };
      glucose_readings: {
        Row: {
          id: string;
          household_id: string;
          profile_id: string;
          value_mgdl: number;
          context: GlucoseContext;
          measured_at: string;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          profile_id: string;
          value_mgdl: number;
          context?: GlucoseContext;
          measured_at?: string;
          note?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["glucose_readings"]["Insert"]>;
        Relationships: [];
      };
      bp_readings: {
        Row: {
          id: string;
          household_id: string;
          profile_id: string;
          systolic: number;
          diastolic: number;
          pulse: number | null;
          arm: "left" | "right" | null;
          position: "sitting" | "standing" | "lying" | null;
          measured_at: string;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          profile_id: string;
          systolic: number;
          diastolic: number;
          pulse?: number | null;
          arm?: "left" | "right" | null;
          position?: "sitting" | "standing" | "lying" | null;
          measured_at?: string;
          note?: string | null;
          created_by?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["bp_readings"]["Insert"]>;
        Relationships: [];
      };
      target_ranges: {
        Row: {
          profile_id: string;
          glucose_fasting_min: number;
          glucose_fasting_max: number;
          glucose_post_meal_max: number;
          glucose_critical_low: number;
          glucose_critical_high: number;
          bp_systolic_max: number;
          bp_diastolic_max: number;
          bp_critical_systolic: number;
          bp_critical_diastolic: number;
          updated_at: string;
        };
        Insert: {
          profile_id: string;
          glucose_fasting_min?: number;
          glucose_fasting_max?: number;
          glucose_post_meal_max?: number;
          glucose_critical_low?: number;
          glucose_critical_high?: number;
          bp_systolic_max?: number;
          bp_diastolic_max?: number;
          bp_critical_systolic?: number;
          bp_critical_diastolic?: number;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["target_ranges"]["Insert"]>;
        Relationships: [];
      };
      reminder_schedules: {
        Row: {
          id: string;
          household_id: string;
          profile_id: string;
          kind: ReminderKind;
          times_of_day: string[];
          days_of_week: number[];
          timezone: string;
          active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id: string;
          profile_id: string;
          kind: ReminderKind;
          times_of_day: string[];
          days_of_week?: number[];
          timezone?: string;
          active?: boolean;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["reminder_schedules"]["Insert"]>;
        Relationships: [];
      };
      reminder_instances: {
        Row: {
          id: string;
          schedule_id: string;
          household_id: string;
          profile_id: string;
          kind: ReminderKind;
          due_at: string;
          status: ReminderStatus;
          follow_up_email_id: string | null;
          completed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          schedule_id: string;
          household_id: string;
          profile_id: string;
          kind: ReminderKind;
          due_at: string;
          status?: ReminderStatus;
          follow_up_email_id?: string | null;
          completed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["reminder_instances"]["Insert"]>;
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          profile_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent: string | null;
          last_success_at: string | null;
          failure_count: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent?: string | null;
          last_success_at?: string | null;
          failure_count?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["push_subscriptions"]["Insert"]>;
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          profile_id: string;
          push_enabled: boolean;
          email_enabled: boolean;
          quiet_hours_start: string | null;
          quiet_hours_end: string | null;
          digest_cadence: DigestCadence;
          critical_alerts_enabled: boolean;
          caregiver_alert_email: string | null;
          updated_at: string;
        };
        Insert: {
          profile_id: string;
          push_enabled?: boolean;
          email_enabled?: boolean;
          quiet_hours_start?: string | null;
          quiet_hours_end?: string | null;
          digest_cadence?: DigestCadence;
          critical_alerts_enabled?: boolean;
          caregiver_alert_email?: string | null;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notification_preferences"]["Insert"]>;
        Relationships: [];
      };
      notification_log: {
        Row: {
          id: string;
          household_id: string | null;
          profile_id: string | null;
          channel: NotificationChannel;
          kind: string;
          provider_message_id: string | null;
          idempotency_key: string;
          status: NotificationStatus;
          payload: Json;
          error: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          household_id?: string | null;
          profile_id?: string | null;
          channel: NotificationChannel;
          kind: string;
          provider_message_id?: string | null;
          idempotency_key: string;
          status?: NotificationStatus;
          payload?: Json;
          error?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notification_log"]["Insert"]>;
        Relationships: [];
      };
      email_suppressions: {
        Row: {
          email: string;
          reason: string;
          origin: string;
          source_id: string | null;
          created_at: string;
        };
        Insert: {
          email: string;
          reason: string;
          origin: string;
          source_id?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["email_suppressions"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: {
      reading_timeline: {
        Row: {
          id: string;
          household_id: string;
          profile_id: string;
          kind: string;
          measured_at: string;
          data: Json;
          created_at: string;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: {
      profile_role: ProfileRole;
      glucose_context: GlucoseContext;
      reminder_kind: ReminderKind;
      reminder_status: ReminderStatus;
      digest_cadence: DigestCadence;
      notification_channel: NotificationChannel;
      notification_status: NotificationStatus;
    };
  };
}
