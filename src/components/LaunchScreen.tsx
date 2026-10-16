import { useEffect, useRef, useState } from "react";
import icon from "@/assets/cadence-icon.png";

const LAUNCH_DURATION_MS = 2400;
const LAUNCH_STARTED_KEY = "cadence.launch-started";

export function LaunchScreen({ enabled }: { enabled: boolean }) {
  const [phase, setPhase] = useState<"burst" | "hold" | "exit" | "gone">(
    enabled ? "burst" : "gone",
  );
  const doneRef = useRef(false);

  useEffect(() => {
    if (!enabled) {
      setPhase("gone");
      return;
    }
    if (doneRef.current) return;

    const storedStart = Number(window.sessionStorage.getItem(LAUNCH_STARTED_KEY));
    const start =
      Number.isFinite(storedStart) && storedStart > 0 ? storedStart : Date.now();
    window.sessionStorage.setItem(LAUNCH_STARTED_KEY, String(start));
    const elapsed = Date.now() - start;

    if (elapsed >= LAUNCH_DURATION_MS) {
      doneRef.current = true;
      setPhase("gone");
      return;
    }

    const remaining = LAUNCH_DURATION_MS - elapsed;

    // Phase timeline (relative to remaining):
    // 0        → burst (logo pops + rings expand)
    // 600ms    → hold  (everything visible)
    // remaining - 500ms → exit (fade + scale)
    const holdDelay = Math.min(600, remaining * 0.28);
    const exitDelay = Math.max(holdDelay + 100, remaining - 500);

    const t1 = window.setTimeout(() => setPhase("hold"), holdDelay);
    const t2 = window.setTimeout(() => setPhase("exit"), exitDelay);
    const t3 = window.setTimeout(() => {
      doneRef.current = true;
      setPhase("gone");
    }, remaining);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [enabled]);

  if (phase === "gone") return null;

  return (
    <div
      className={[
        "cadence-launch",
        phase === "burst" && "cadence-launch--burst",
        phase === "hold" && "cadence-launch--hold",
        phase === "exit" && "cadence-launch--exit",
      ]
        .filter(Boolean)
        .join(" ")}
      aria-hidden="true"
    >
      {/* Deep ambient glow */}
      <div className="cadence-launch__bg-glow" />
      <div className="cadence-launch__bg-glow cadence-launch__bg-glow--2" />

      {/* Particle ring burst */}
      <div className="cadence-launch__burst-ring cadence-launch__burst-ring--1" />
      <div className="cadence-launch__burst-ring cadence-launch__burst-ring--2" />
      <div className="cadence-launch__burst-ring cadence-launch__burst-ring--3" />

      {/* Logo */}
      <div className="cadence-launch__logo-wrap">
        {/* Subtle orbit rings */}
        <span className="cadence-launch__ring cadence-launch__ring--outer" />
        <span className="cadence-launch__ring cadence-launch__ring--inner" />

        <img
          src={icon}
          alt=""
          width={1024}
          height={1024}
          className="cadence-launch__logo"
        />

        {/* Shine sweep */}
        <div className="cadence-launch__shine" />
      </div>

      {/* Text */}
      <div className="cadence-launch__name">Cadence</div>
      <div className="cadence-launch__note">Music, beautifully played</div>
    </div>
  );
}
