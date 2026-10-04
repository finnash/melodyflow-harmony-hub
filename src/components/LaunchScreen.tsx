import { useEffect, useState } from "react";
import icon from "@/assets/cadence-icon.png";

const LAUNCH_DURATION_MS = 1800;

export function LaunchScreen({ enabled }: { enabled: boolean }) {
  const [visible, setVisible] = useState(enabled);

  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }

    const timer = window.setTimeout(() => setVisible(false), LAUNCH_DURATION_MS);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  if (!visible) return null;

  return (
    <div className="cadence-launch" aria-hidden="true">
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