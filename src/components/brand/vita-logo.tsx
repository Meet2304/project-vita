import { cn } from "@/lib/utils";

export function VitaLogo({
  className,
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden>
        <circle cx="16" cy="5.5" r="2.4" fill="#0F2A1F" />
        <path
          d="M7 12.5C9.8 18.2 12.4 24.2 16 28c3.6-3.8 6.2-9.8 9-15.5"
          stroke="#2E7D32"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M10.5 12.5C12.6 17.2 14.5 22 16.5 25.5"
          stroke="#8BCF8A"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark ? (
        <div className="leading-none">
          <div className="font-heading text-lg font-bold tracking-tight text-ink">Vita</div>
          <div className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.14em] text-muted">
            Live better. Every day.
          </div>
        </div>
      ) : null}
    </div>
  );
}
