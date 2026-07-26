import { Text } from "react-email";
import { COLORS, VitaLayout } from "./_components/vita-layout";

export interface ReminderHealthEmailProps {
  caregiverName: string;
  memberName: string;
  issue: string;
  appUrl: string;
}

export function ReminderHealthEmail({
  caregiverName,
  memberName,
  issue,
  appUrl,
}: ReminderHealthEmailProps) {
  return (
    <VitaLayout
      preview={`Reminder issue for ${memberName}: ${issue}`}
      heading="Reminder delivery needs attention"
      actionUrl={appUrl}
      actionLabel="Review notifications"
    >
      <Text style={styles.lead}>Hi {caregiverName},</Text>
      <Text style={styles.body}>
        We noticed an issue with reminders for <strong>{memberName}</strong>: {issue}
      </Text>
      <Text style={styles.note}>
        Open Vita to review notification settings, push subscriptions, and recent reminder activity.
      </Text>
    </VitaLayout>
  );
}

const styles = {
  lead: {
    color: COLORS.ink,
    fontSize: "16px",
    lineHeight: "1.6",
    margin: "0 0 8px",
  },
  body: {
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

export default ReminderHealthEmail;
