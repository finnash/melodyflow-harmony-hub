import { cn } from "@/lib/utils";

/**
 * Waveform-C brand mark matching the Cadence 2.0 reference.
 */
export function CadenceMark({
  className,
  showWordmark = true,
}: {
  className?: string;
  showWordmark?: boolean;
}) {
  return (
    <div className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden
        className="shrink-0"
      >
        <defs>
          <linearGradient id="cadence-wave-grad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#7AB3FA" />
            <stop offset="100%" stopColor="#3B82F6" />
          </linearGradient>
        </defs>
        <rect x="2.5" y="13" width="3" height="10" rx="1.5" fill="url(#cadence-wave-grad)" />
        <rect x="7" y="8.5" width="3" height="19" rx="1.5" fill="url(#cadence-wave-grad)" />
        <rect x="11.5" y="4.5" width="3" height="27" rx="1.5" fill="url(#cadence-wave-grad)" />
        <rect x="16" y="2" width="3" height="11" rx="1.5" fill="url(#cadence-wave-grad)" />
        <rect x="16" y="23" width="3" height="11" rx="1.5" fill="url(#cadence-wave-grad)" />
        <rect x="20.5" y="2" width="3" height="8.5" rx="1.5" fill="url(#cadence-wave-grad)" />
        <rect x="20.5" y="25.5" width="3" height="8.5" rx="1.5" fill="url(#cadence-wave-grad)" />
        <rect x="25" y="4" width="3" height="7" rx="1.5" fill="url(#cadence-wave-grad)" />
        <rect x="25" y="25" width="3" height="7" rx="1.5" fill="url(#cadence-wave-grad)" />
        <rect x="29.5" y="7.5" width="3" height="5.5" rx="1.5" fill="url(#cadence-wave-grad)" />
        <rect x="29.5" y="23" width="3" height="5.5" rx="1.5" fill="url(#cadence-wave-grad)" />
      </svg>
      {showWordmark ? (
        <span className="font-sans text-[19px] font-bold tracking-tight text-foreground">
          Cadence
        </span>
      ) : null}
    </div>
  );
}
