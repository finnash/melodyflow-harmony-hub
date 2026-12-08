import React, { useEffect, useState } from "react";

const DURATION = 1850;
const KEY = "cadence.launch-started";

const SPLASH_BARS: { id: string; x: number; y: number; h: number; delay: number; oy: number }[] = [
  { id: "c1", x: 6, y: 34, h: 32, delay: 0.08, oy: 50 },
  { id: "c2", x: 17.5, y: 21, h: 58, delay: 0.16, oy: 50 },
  { id: "c3", x: 29, y: 12, h: 76, delay: 0.24, oy: 50 },
  { id: "c4t", x: 40.5, y: 7, h: 30, delay: 0.34, oy: 37 },
  { id: "c4b", x: 40.5, y: 63, h: 30, delay: 0.34, oy: 63 },
  { id: "c5t", x: 52, y: 7, h: 24, delay: 0.43, oy: 31 },
  { id: "c5b", x: 52, y: 69, h: 24, delay: 0.43, oy: 69 },
  { id: "c6t", x: 63.5, y: 11, h: 21, delay: 0.51, oy: 32 },
  { id: "c6b", x: 63.5, y: 68, h: 21, delay: 0.51, oy: 68 },
  { id: "c7t", x: 75, y: 17, h: 17, delay: 0.59, oy: 34 },
  { id: "c7b", x: 75, y: 66, h: 17, delay: 0.59, oy: 66 },
  { id: "c8t", x: 86.5, y: 25, h: 13, delay: 0.67, oy: 38 },
  { id: "c8b", x: 86.5, y: 62, h: 13, delay: 0.67, oy: 62 },
];

const WORDMARK = "Cadence".split("");

/**
 * Minimal brand-only launch screen per cadence-design-spec.md §4.1:
 * concentric ripples + sequential 13-bar waveform rise + letter-by-letter reveal.
 */
export function LaunchScreen({ enabled }: { enabled: boolean }) {
  const [visible, setVisible] = useState(enabled);
  const gradId = React.useId();

  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }
    let remaining = DURATION;
    try {
      const stored = Number(sessionStorage.getItem(KEY));
      const start = Number.isFinite(stored) && stored > 0 ? stored : Date.now();
      sessionStorage.setItem(KEY, String(start));
      remaining = Math.max(0, DURATION - (Date.now() - start));
    } catch {
      /* Storage restrictions must never trap the launch layer. */
    }
    if (!remaining) {
      setVisible(false);
      return;
    }
    const timer = setTimeout(
      () => setVisible(false),
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 200 : remaining,
    );
    return () => clearTimeout(timer);
  }, [enabled]);

  if (!visible) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden"
      style={{ background: "var(--cadence-player-bg, linear-gradient(180deg, #202938 0%, #1B2331 50%, #16202F 100%))" }}
      aria-hidden="true"
    >
      {/* Soft radial bloom */}
      <div
        className="pointer-events-none absolute size-72 rounded-full opacity-35 blur-3xl"
        style={{ background: "var(--cadence-accent-swatch, #4E8EE9)" }}
      />

      {/* Concentric acoustic ring ripples */}
      <div className="relative flex size-44 items-center justify-center">
        <span
          className="cadence-splash-ripple absolute inset-0 rounded-full border"
          style={{ borderColor: "var(--cadence-accent-highlight, #7DA8F7)" }}
        />
        <span
          className="cadence-splash-ripple absolute inset-0 rounded-full border"
          style={{ borderColor: "var(--cadence-accent-highlight, #7DA8F7)", animationDelay: "0.42s" }}
        />

        <svg width="84" height="84" viewBox="0 0 100 100" fill="none" className="relative z-10">
          <defs>
            <linearGradient id={gradId} x1="50" y1="6" x2="50" y2="94" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="var(--cadence-accent-highlight, #7DA8F7)" />
              <stop offset="100%" stopColor="var(--cadence-accent-swatch, #4E8EE9)" />
            </linearGradient>
          </defs>
          {SPLASH_BARS.map((bar) => (
            <rect
              key={bar.id}
              x={bar.x}
              y={bar.y}
              width="7.2"
              height={bar.h}
              rx="3.6"
              fill={`url(#${gradId})`}
              className="cadence-splash-bar"
              style={{
                transformOrigin: `${bar.x + 3.6}px ${bar.oy}px`,
                animationDelay: `${bar.delay}s`,
              }}
            />
          ))}
        </svg>
      </div>

      {/* Letter-by-letter wordmark reveal */}
      <div className="mt-5 flex items-center font-sans text-[26px] font-bold tracking-[-0.02em] text-[#F4F6FA]">
        {WORDMARK.map((ch, idx) => (
          <span
            key={idx}
            className="cadence-splash-letter inline-block"
            style={{ animationDelay: `${0.88 + idx * 0.055}s` }}
          >
            {ch}
          </span>
        ))}
      </div>
    </div>
  );
}
