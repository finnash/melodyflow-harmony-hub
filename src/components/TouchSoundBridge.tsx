import { useEffect } from "react";
import { usePrefs } from "@/lib/store";
import { playTouchSound } from "@/lib/touch-sound";

export function TouchSoundBridge() {
  const { prefs, ready } = usePrefs();
  useEffect(() => {
    if (!ready || !prefs.audio.touchSounds) return;
    const press = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const control = target.closest("button, a, [role='button'], input[type='checkbox'], input[type='radio']");
      if (!control || control.matches(":disabled, [aria-disabled='true'], [data-touch-sound='off']")) return;
      void playTouchSound();
    };
    document.addEventListener("click", press, { capture: true });
    return () => document.removeEventListener("click", press, { capture: true });
  }, [prefs.audio.touchSounds, ready]);
  return null;
}