import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { DitherArea } from "@/components/charts/dither-area";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  value: string;
  unit?: string;
  delta?: string;
  deltaPositive?: boolean;
  series?: number[];
  tone?: "green" | "red" | "neutral";
  className?: string;
}

export function MetricCard({
  label,
  value,
  unit,
  delta,
  deltaPositive = true,
  series = [],
  tone = "green",
  className,
}: MetricCardProps) {
  const stroke =
    tone === "red" ? "#C62828" : tone === "neutral" ? "#5F7368" : "#2E7D32";

  return (
    <Card className={cn("overflow-hidden p-4", className)}>
      <CardHeader className="mb-2">
        <CardTitle>{label}</CardTitle>
        {delta ? (
          <span
            className={cn(
              "font-data text-xs",
              deltaPositive ? "text-primary" : "text-danger",
            )}
          >
            {deltaPositive ? "▲" : "▼"} {delta}
          </span>
        ) : null}
      </CardHeader>
      <div className="mb-3 flex items-baseline gap-1.5">
        <span className="font-data text-3xl font-semibold tracking-tight text-ink">{value}</span>
        {unit ? <span className="text-sm text-muted">{unit}</span> : null}
      </div>
      {series.length > 1 ? (
        <div className="-mx-1 h-12">
          <DitherArea data={series} color={stroke} />
        </div>
      ) : null}
    </Card>
  );
}
