import { cn } from "@/lib/utils";

export function AxisLabel({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("font-data text-[11px] uppercase tracking-wide text-muted", className)}>
      {children}
    </span>
  );
}
