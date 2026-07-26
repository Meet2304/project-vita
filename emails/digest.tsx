import { Hr, Section, Text } from "react-email";
import { COLORS, VitaLayout } from "./_components/vita-layout";

export interface DigestItem {
  memberName: string;
  summary: string;
}

export interface DigestEmailProps {
  caregiverName: string;
  periodLabel: string;
  items: DigestItem[];
  appUrl: string;
}

export function DigestEmail({ caregiverName, periodLabel, items, appUrl }: DigestEmailProps) {
  return (
    <VitaLayout
      preview={`${periodLabel} health digest for your household`}
      heading={`Hi ${caregiverName}, your ${periodLabel} digest`}
      actionUrl={appUrl}
      actionLabel="Open dashboard"
    >
      <Text style={styles.lead}>
        Here is a summary of recent activity across your household members.
      </Text>

      {items.map((item, index) => (
        <Section key={`${item.memberName}-${index}`}>
          {index > 0 ? <Hr style={styles.divider} /> : null}
          <Text style={styles.memberName}>{item.memberName}</Text>
          <Text style={styles.summary}>{item.summary}</Text>
        </Section>
      ))}
    </VitaLayout>
  );
}

const styles = {
  lead: {
    color: COLORS.ink,
    fontSize: "16px",
    lineHeight: "1.6",
    margin: "0 0 20px",
  },
  divider: {
    borderColor: COLORS.wash,
    margin: "16px 0",
  },
  memberName: {
    color: COLORS.primary,
    fontSize: "15px",
    fontWeight: 600,
    margin: "0 0 4px",
  },
  summary: {
    color: COLORS.ink,
    fontSize: "15px",
    lineHeight: "1.5",
    margin: 0,
  },
} satisfies Record<string, React.CSSProperties>;

export default DigestEmail;
