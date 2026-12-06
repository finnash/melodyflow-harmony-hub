import { useEffect, useRef, useState } from "react";

type WaveProgressBarProps = {
  value: number;
  max: number;
  playing: boolean;
  onChange: (nextValue: number) => void;
  onCommit: (nextValue: number) => void;
};

/**
 * Interactive seekbar with a lightweight animated multi-layer wave ribbon
 * over the played region and a glowing circular thumb.
 */
export function WaveProgressBar({
  value,
  max,
  playing,
  onChange,
  onCommit,
}: WaveProgressBarProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dragging, setDragging] = useState(false);

  const safeMax = Math.max(max, 1);
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const percent = ratio * 100;
  const ratioRef = useRef(ratio);
  ratioRef.current = ratio;

  // Draw lightweight layered sine waves only over the played portion.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    let lastTime = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (playing) {
        phase += dt * 3.2;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(1, Math.round(rect.width * dpr));
      const height = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      ctx.clearRect(0, 0, width, height);
      const playedWidth = width * ratioRef.current;
      if (playedWidth > 2) {
        const trackH = 6 * dpr;
        const baseY = (height - trackH) / 2 + 2 * dpr;
        const maxAmp = (playing ? 11 : 3.5) * dpr;

        const layers = [
          { freq: 0.022, speed: 1.0, ampScale: 1.0, alpha: 0.4, color: "#4B98F4" },
          { freq: 0.034, speed: -1.35, ampScale: 0.72, alpha: 0.48, color: "#A9C9F4" },
          { freq: 0.015, speed: 0.7, ampScale: 0.58, alpha: 0.34, color: "#DCE4F0" },
        ];

        for (const layer of layers) {
          ctx.beginPath();
          ctx.moveTo(0, baseY);
          const step = Math.max(2, Math.round(3 * dpr));
          for (let x = 0; x <= playedWidth; x += step) {
            const normX = x / playedWidth;
            // Taper smoothly at start and at the thumb
            const envelope = Math.sin(normX * Math.PI);
            const wave =
              0.5 +
              0.5 * Math.sin(x * (layer.freq / dpr) + phase * layer.speed);
            const y = baseY - envelope * wave * maxAmp * layer.ampScale;
            ctx.lineTo(x, y);
          }
          ctx.lineTo(playedWidth, baseY);
          ctx.closePath();
          ctx.fillStyle = layer.color;
          ctx.globalAlpha = layer.alpha;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (playing) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);

  const positionFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return value;
    const rect = el.getBoundingClientRect();
    const nextRatio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(rect.width, 1)));
    return Math.round(nextRatio * safeMax);
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={Math.round(value)}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        onChange(positionFromClientX(e.clientX));
      }}
      onPointerMove={(e) => {
        if (!dragging) return;
        onChange(positionFromClientX(e.clientX));
      }}
      onPointerUp={(e) => {
        if (!dragging) return;
        setDragging(false);
        const committed = positionFromClientX(e.clientX);
        onCommit(committed);
      }}
      onPointerCancel={() => setDragging(false)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          onCommit(Math.min(safeMax, value + 5));
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          onCommit(Math.max(0, value - 5));
        }
      }}
      className="relative flex h-9 w-full cursor-pointer touch-none select-none items-center"
    >
      {/* Wave ribbon canvas centered with the track */}
      <canvas
        ref={canvasRef}
        aria-hidden
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Base track */}
      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/20">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#4B98F4] via-[#A9C9F4] to-[#DCE4F0]"
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* Glowing circular thumb */}
      <div
        aria-hidden
        className="pointer-events-none absolute top-1/2 size-4 rounded-full border-[2.5px] border-white bg-[#4B98F4] shadow-[0_0_12px_rgba(75,152,244,0.85)] transition-transform duration-150"
        style={{
          left: `${percent}%`,
          transform: `translate(-50%, -50%) scale(${dragging ? 1.2 : 1})`,
        }}
      />
    </div>
  );
}
