import React from "react";
import { cn } from "@/lib/utils";

/**
 * Exact 13-bar (8-column) Cadence Waveform "C" Monogram from cadence-design-spec.md.
 */
export function CadenceMark({
  size = 28,
  className,
  showWordmark = true,
  accentTop = "var(--cadence-accent-highlight, #7DA8F7)",
  accentBottom = "var(--cadence-accent-swatch, #4E8EE9)",
}: {
  size?: number;
  className?: string;
  showWordmark?: boolean;
  accentTop?: string;
  accentBottom?: string;
}) {
  const gradId = React.useId();

  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id={gradId} x1="50" y1="6" x2="50" y2="94" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={accentTop} />
            <stop offset="100%" stopColor={accentBottom} />
          </linearGradient>
        </defs>
        <rect x="6" y="34" width="7.2" height="32" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="17.5" y="21" width="7.2" height="58" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="29" y="12" width="7.2" height="76" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="40.5" y="7" width="7.2" height="30" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="40.5" y="63" width="7.2" height="30" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="52" y="7" width="7.2" height="24" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="52" y="69" width="7.2" height="24" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="63.5" y="11" width="7.2" height="21" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="63.5" y="68" width="7.2" height="21" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="75" y="17" width="7.2" height="17" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="75" y="66" width="7.2" height="17" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="86.5" y="25" width="7.2" height="13" rx="3.6" fill={`url(#${gradId})`} />
        <rect x="86.5" y="62" width="7.2" height="13" rx="3.6" fill={`url(#${gradId})`} />
      </svg>
      {showWordmark ? (
        <span className="font-sans text-[19px] font-bold tracking-[-0.02em] text-foreground">
          Cadence
        </span>
      ) : null}
    </div>
  );
}
