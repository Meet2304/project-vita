import { Section, Text } from "react-email";
import { COLORS, VitaLayout } from "./_components/vita-layout";

export type CriticalAlertKind = "glucose" | "blood_pressure";

export interface CriticalAlertEmailProps {
  memberName: string;
  kind: CriticalAlertKind;
  valueLabel: string;
  statusLabel: string;
  measuredAt: string;
  appUrl: string;
}

function kindLabel(kind: CriticalAlertKind): string {
  return kind === "glucose" ? "Blood glucose" : "Blood pressure";
}

export function CriticalAlertEmail({
  memberName,
  kind,
  valueLabel,
  statusLabel,
  measuredAt,
  appUrl,
}: CriticalAlertEmailProps) {
  const label = kindLabel(kind);

  return (
    <VitaLayout
      preview={`Critical ${label.toLowerCase()} alert for ${memberName}`}
      heading={`Critical ${label.toLowerCase()} reading`}
      actionUrl={appUrl}
      actionLabel="View in Vita"
      footer="Vita · Critical health alert — please review promptly"
    >
      <Section style={styles.alertBox}>
        <Text style={styles.alertTitle}>{statusLabel}</Text>
        <Text style={styles.value}>{valueLabel}</Text>
        <Text style={styles.meta}>
          {memberName} · {measuredAt}
        </Text>
      </Section>
      <Text style={styles.lead}>
        A {label.toLowerCase()} reading for {memberName} is outside the critical range configured
        for your household. Please review the measurement and follow your care plan.
      </Text>
    </VitaLayout>
  );
}

const styles = {
  alertBox: {
    backgroundColor: "#FFF3F3",
    border: "1px solid #FFCDD2",
    borderRadius: "12px",
    margin: "0 0 16px",
    padding: "16px 18px",
  },
  alertTitle: {
    color: "#B71C1C",
    fontSize: "13px",
    fontWeight: 600,
    letterSpacing: "0.04em",
    margin: "0 0 8px",
    textTransform: "uppercase" as const,
  },
  value: {
    color: COLORS.ink,
    fontSize: "22px",
    fontWeight: 600,
    margin: "0 0 6px",
  },
  meta: {
    color: COLORS.muted,
    fontSize: "14px",
    margin: 0,
  },
  lead: {
    color: COLORS.ink,
    fontSize: "16px",
    lineHeight: "1.6",
    margin: 0,
  },
} satisfies Record<string, React.CSSProperties>;

export default CriticalAlertEmail;
