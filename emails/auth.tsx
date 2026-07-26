import { Text } from "react-email";
import { COLORS, VitaLayout } from "./_components/vita-layout";

export interface AuthEmailProps {
  subject: string;
  preview: string;
  heading: string;
  body: string;
  actionUrl: string;
  actionLabel: string;
}

export function AuthEmail({
  preview,
  heading,
  body,
  actionUrl,
  actionLabel,
}: AuthEmailProps) {
  return (
    <VitaLayout
      preview={preview}
      heading={heading}
      actionUrl={actionUrl}
      actionLabel={actionLabel}
      footer="Vita · Secure sign-in"
    >
      <Text style={styles.body}>{body}</Text>
      <Text style={styles.note}>
        If you did not request this email, you can safely ignore it.
      </Text>
    </VitaLayout>
  );
}

const styles = {
  body: {
    color: COLORS.ink,
    fontSize: "16px",
    lineHeight: "1.6",
    margin: "0 0 12px",
    whiteSpace: "pre-wrap" as const,
  },
  note: {
    color: COLORS.muted,
    fontSize: "14px",
    lineHeight: "1.5",
    margin: 0,
  },
} satisfies Record<string, React.CSSProperties>;

export default AuthEmail;
