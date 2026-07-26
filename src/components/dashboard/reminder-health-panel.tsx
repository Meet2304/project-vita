import { AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/card";

interface ReminderHealthPanelProps {
  issues: Array<{ memberName: string; issue: string }>;
  missedCount: number;
}

export function ReminderHealthPanel({ issues, missedCount }: ReminderHealthPanelProps) {
  if (issues.length === 0 && missedCount === 0) {
    return (
      <Card className="border-accent/40 bg-wash/60">
        <p className="text-sm text-ink">
          Reminder health looks good — no stale push subscriptions or missed readings flagged.
        </p>
      </Card>
    );
  }

  return (
    <Card className="border-warning/30 bg-[#FFF8F1]">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <div>
          <h2 className="font-heading text-base font-semibold text-ink">Reminder health</h2>
          {missedCount > 0 ? (
            <p className="mt-1 text-sm text-muted">{missedCount} missed reminder(s) recently.</p>
          ) : null}
          <ul className="mt-2 space-y-1 text-sm text-ink">
            {issues.map((issue, i) => (
              <li key={`${issue.memberName}-${i}`}>
                <span className="font-medium">{issue.memberName}:</span> {issue.issue}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
