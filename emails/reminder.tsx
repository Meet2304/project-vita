import { Text } from "react-email";
import { COLORS, VitaLayout } from "./_components/vita-layout";

export type ReminderKind = "glucose" | "blood_pressure";

export interface ReminderEmailProps {
  memberName: string;
  kind: ReminderKind;
  dueLabel: string;
  appUrl: string;
}

function kindLabel(kind: ReminderKind): string {
  return kind === "glucose" ? "blood glucose" : "blood pressure";
}

export function ReminderEmail({ memberName, kind, dueLabel, appUrl }: ReminderEmailProps) {
  const label = kindLabel(kind);

  return (
    <VitaLayout
      preview={`Time to log ${label} · ${dueLabel}`}
      heading={`${memberName}, time for your ${label} check`}
      actionUrl={appUrl}
      actionLabel="Log reading"
    >
      <Text style={styles.lead}>
        Your scheduled {label} reminder is due {dueLabel}. Tap below to record your reading in
        Vita.
      </Text>
      <Text style={styles.note}>
        If you already logged this reading, you can ignore this message.
      </Text>
    </VitaLayout>
  );
}

const styles = {
  lead: {
    color: COLORS.ink,
    fontSize: "16px",
    lineHeight: "1.6",
    margin: "0 0 12px",
  },
  note: {
    color: COLORS.muted,
    fontSize: "14px",
    lineHeight: "1.5",
    margin: 0,
  },
} satisfies Record<string, React.CSSProperties>;

export default ReminderEmail;
