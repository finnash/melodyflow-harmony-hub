import { useEffect, useState } from "react";
const DURATION = 1800;
const KEY = "cadence.launch-started";
export function LaunchScreen({ enabled }: { enabled: boolean }) {
  const [visible, setVisible] = useState(enabled);
  useEffect(() => {
    if (!enabled) { setVisible(false); return; }
    let remaining = DURATION;
    try {
      const stored = Number(sessionStorage.getItem(KEY));
      const start = Number.isFinite(stored) && stored > 0 ? stored : Date.now();
      sessionStorage.setItem(KEY, String(start));
      remaining = Math.max(0, DURATION - (Date.now() - start));
    } catch { /* Storage restrictions must never trap the launch layer. */ }
    if (!remaining) { setVisible(false); return; }
    const timer = setTimeout(() => setVisible(false), window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 200 : remaining);
    return () => clearTimeout(timer);
  }, [enabled]);
  if (!visible) return null;
  return <div className="cadence-launch" aria-hidden="true" onAnimationEnd={e => { if(e.animationName === "cadence-launch-screen") setVisible(false); }}>
    <svg className="cadence-launch-mark" viewBox="0 0 100 100" fill="none" aria-hidden="true">
      <path className="cadence-mark-outer" d="M55 14 A36 36 0 0 0 55 86" pathLength="1" />
      <path className="cadence-mark-inner" d="M55 28 A22 22 0 0 0 55 72" pathLength="1" />
      <circle className="cadence-mark-center" cx="48" cy="50" r="9" />
    </svg>
  </div>;
}
