import * as React from "react";
import {
  Body,
  Button,
  Container,
  Font,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Text,
} from "react-email";

const COLORS = {
  ink: "#0F2A1F",
  primary: "#2E7D32",
  accent: "#8BCF8A",
  wash: "#DDEED9",
  canvas: "#F5F7F5",
  muted: "#5F7368",
  surface: "#FFFFFF",
} as const;

export interface VitaLayoutProps {
  preview: string;
  heading: string;
  children: React.ReactNode;
  actionUrl?: string;
  actionLabel?: string;
  footer?: string;
}

export function VitaLayout({
  preview,
  heading,
  children,
  actionUrl,
  actionLabel,
  footer = "Vita · Household health monitoring",
}: VitaLayoutProps) {
  return (
    <Html lang="en">
      <Head>
        <Font
          fontFamily="Inter"
          fallbackFontFamily="Helvetica"
          webFont={{
            url: "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfAZ9hiJ-Ek-_EeA.woff2",
            format: "woff2",
          }}
          fontWeight={400}
          fontStyle="normal"
        />
        <Font
          fontFamily="Inter"
          fallbackFontFamily="Helvetica"
          webFont={{
            url: "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuI6fAZ9hiJ-Ek-_EeA.woff2",
            format: "woff2",
          }}
          fontWeight={600}
          fontStyle="normal"
        />
      </Head>
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Section style={styles.brandBar}>
            <Text style={styles.brandMark}>Vita</Text>
          </Section>

          <Section style={styles.card}>
            <Heading style={styles.heading}>{heading}</Heading>
            {children}

            {actionUrl && actionLabel ? (
              <Section style={styles.buttonWrap}>
                <Button href={actionUrl} style={styles.button}>
                  {actionLabel}
                </Button>
              </Section>
            ) : null}
          </Section>

          <Text style={styles.footer}>{footer}</Text>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    backgroundColor: COLORS.canvas,
    margin: 0,
    padding: "32px 16px",
    fontFamily: "Inter, Helvetica, Arial, sans-serif",
  },
  container: {
    maxWidth: "560px",
    margin: "0 auto",
  },
  brandBar: {
    marginBottom: "16px",
  },
  brandMark: {
    color: COLORS.primary,
    fontSize: "18px",
    fontWeight: 600,
    letterSpacing: "-0.02em",
    margin: 0,
  },
  card: {
    backgroundColor: COLORS.surface,
    border: `1px solid ${COLORS.wash}`,
    borderRadius: "16px",
    padding: "32px 28px",
  },
  heading: {
    color: COLORS.ink,
    fontSize: "24px",
    fontWeight: 600,
    lineHeight: "1.3",
    margin: "0 0 16px",
  },
  buttonWrap: {
    marginTop: "28px",
  },
  button: {
    backgroundColor: COLORS.primary,
    borderRadius: "999px",
    color: COLORS.surface,
    display: "inline-block",
    fontSize: "15px",
    fontWeight: 600,
    padding: "12px 24px",
    textDecoration: "none",
  },
  footer: {
    color: COLORS.muted,
    fontSize: "12px",
    lineHeight: "1.5",
    margin: "20px 0 0",
    textAlign: "center" as const,
  },
} satisfies Record<string, React.CSSProperties>;

export { COLORS };
