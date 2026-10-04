import { useEffect, useState } from "react";
import icon from "@/assets/cadence-icon.png";

const LAUNCH_DURATION_MS = 1800;
const LAUNCH_STARTED_KEY = "cadence.launch-started";

export function LaunchScreen({ enabled }: { enabled: boolean }) {
  const [visible, setVisible] = useState(enabled);

  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }

    const storedStart = Number(window.sessionStorage.getItem(LAUNCH_STARTED_KEY));
    const start = Number.isFinite(storedStart) && storedStart > 0 ? storedStart : Date.now();
    window.sessionStorage.setItem(LAUNCH_STARTED_KEY, String(start));
    const remaining = Math.max(0, LAUNCH_DURATION_MS - (Date.now() - start));
    if (remaining === 0) {
      setVisible(false);
      return;
    }

    const timer = window.setTimeout(() => setVisible(false), remaining);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  if (!visible) return null;

  return (
    <div
      className="cadence-launch"
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.animationName === "cadence-launch-screen") setVisible(false);
      }}
    >
      <div className="cadence-launch__halo" />
      <div className="cadence-launch__logo-wrap">
        <span className="cadence-launch__ring cadence-launch__ring--outer" />
        <span className="cadence-launch__ring cadence-launch__ring--inner" />
        <img
          src={icon}
          alt=""
          width={1024}
          height={1024}
          className="cadence-launch__logo"
        />
      </div>
      <div className="cadence-launch__name">Cadence</div>
      <div className="cadence-launch__note">Music, beautifully played</div>
    </div>
  );
}