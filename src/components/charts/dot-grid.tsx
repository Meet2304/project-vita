import { cn } from "@/lib/utils";

interface DotGridProps {
  /** 0 = empty, 1 = partial, 2 = complete */
  values: number[];
  labels?: string[];
  className?: string;
}

export function DotGrid({ values, labels, className }: DotGridProps) {
  return (
    <div className={cn("flex items-end gap-2", className)}>
      {values.map((value, i) => (
        <div key={i} className="flex flex-col items-center gap-1.5">
          <div
            className={cn(
              "h-3 w-3 rounded-full",
              value >= 2 && "bg-primary",
              value === 1 && "bg-accent",
              value <= 0 && "bg-wash ring-1 ring-border",
            )}
            title={labels?.[i]}
          />
          {labels?.[i] ? (
            <span className="font-data text-[10px] uppercase text-muted">{labels[i]}</span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
