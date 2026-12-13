const tintCache = new Map<string, string>();

const FALLBACK_PALETTE = [
  "#5B8DF2",
  "#9B72CF",
  "#4EA88C",
  "#E27D60",
  "#50A7C2",
  "#D483A8",
  "#6B7FD7",
  "#C9965B",
];

function hashTintFallback(url: string): string {
  let h = 2166136261;
  for (let i = 0; i < url.length; i += 1) {
    h ^= url.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return FALLBACK_PALETTE[Math.abs(h) % FALLBACK_PALETTE.length]!;
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, "0")}${clamp(g).toString(16).padStart(2, "0")}${clamp(b).toString(16).padStart(2, "0")}`;
}

/** Boost dark or washed pixels so dynamic glows always stay luminous over dark Cadence themes. */
function refineTintColor(r: number, g: number, b: number): string {
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  let rr = r;
  let gg = g;
  let bb = b;
  if (lum < 0.35) {
    const boost = 0.42 / Math.max(0.08, lum);
    rr = Math.min(240, r * boost + 32);
    gg = Math.min(240, g * boost + 32);
    bb = Math.min(240, b * boost + 32);
  }
  return rgbToHex(rr, gg, bb);
}

/**
 * Extracts a subtle dominant accent tint hex from an album cover URL.
 * Caches by URL and falls back cleanly if CORS pixel readback is blocked.
 */
export async function extractArtworkTint(imageUrl: string | undefined): Promise<string> {
  if (!imageUrl || typeof window === "undefined") return "#4E8EE9";
  const cached = tintCache.get(imageUrl);
  if (cached) return cached;

  return new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    let settled = false;

    const finish = (hex: string) => {
      if (settled) return;
      settled = true;
      tintCache.set(imageUrl, hex);
      resolve(hex);
    };

    const timer = window.setTimeout(() => finish(hashTintFallback(imageUrl)), 2500);

    img.onload = () => {
      window.clearTimeout(timer);
      try {
        const size = 24;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) {
          finish(hashTintFallback(imageUrl));
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        let weightedR = 0;
        let weightedG = 0;
        let weightedB = 0;
        let totalWeight = 0;

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3] ?? 255;
          if (a < 128) continue;
          const r = data[i] ?? 0;
          const g = data[i + 1] ?? 0;
          const b = data[i + 2] ?? 0;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          if (lum < 0.08 || lum > 0.92) continue;
          const w = 0.25 + sat * 2.5;
          weightedR += r * w;
          weightedG += g * w;
          weightedB += b * w;
          totalWeight += w;
        }

        if (totalWeight > 0) {
          finish(
            refineTintColor(
              weightedR / totalWeight,
              weightedG / totalWeight,
              weightedB / totalWeight,
            ),
          );
          return;
        }
      } catch {
        /* CORS-tainted canvas falls back cleanly */
      }
      finish(hashTintFallback(imageUrl));
    };

    img.onerror = () => {
      window.clearTimeout(timer);
      finish(hashTintFallback(imageUrl));
    };

    img.src = imageUrl;
  });
}
