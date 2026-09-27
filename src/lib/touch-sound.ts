let context: AudioContext | null = null;
let lastPlayedAt = 0;

export async function playTouchSound() {
  if (typeof window === "undefined") return;
  const playedAt = performance.now();
  if (playedAt - lastPlayedAt < 45) return;
  lastPlayedAt = playedAt;
  try {
    if (!context || context.state === "closed") context = new AudioContext({ latencyHint: "interactive" });
    if (context.state === "suspended") await context.resume();
    if (context.state !== "running") return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(540, now);
    oscillator.frequency.exponentialRampToValueAtTime(360, now + 0.03);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.025, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.05);
    oscillator.addEventListener("ended", () => {
      oscillator.disconnect();
      gain.disconnect();
    }, { once: true });
  } catch {
    // Sound feedback is optional; unsupported devices stay silent.
  }
}