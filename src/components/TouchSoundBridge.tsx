import { useEffect } from "react";
import { usePrefs } from "@/lib/store";
import { playTouchSound } from "@/lib/touch-sound";

export function TouchSoundBridge() {
  const { prefs, ready } = usePrefs();
  useEffect(() => {
    if (!ready || !prefs.audio.touchSounds) return;
    const press = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (!target.closest("button, a, [role='button']")) return;
      playTouchSound();
    };
    document.addEventListener("pointerdown", press, { passive: true });
    return () => document.removeEventListener("pointerdown", press);
  }, [prefs.audio.touchSounds, ready]);
  return null;
}