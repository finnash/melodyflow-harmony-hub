import React from 'react';

export type DeviceTier = 'compact' | 'standard' | 'large' | 'tablet';

export interface ResponsiveLayoutMetrics {
  width: number;
  height: number;
  pixelRatio: number;
  tier: DeviceTier;
  /** Clamped proportional UI scale relative to 390x844 baseline */
  scale: number;
  /** Guaranteed ergonomic tap target size (Material 3 / HIG >= 44px) */
  touchTargetPx: number;
  /** Primary Play/Pause button diameter */
  playButtonPx: number;
  /** Dynamically bounded square artwork size so transport never clips on short Android emulators */
  artworkSizePx: number;
  /** Lyric Player compact artwork size leaving generous vertical room for live lyrics */
  lyricArtworkSizePx: number;
  horizontalPaddingPx: number;
  bottomClearancePx: number;
  /** Ready-to-apply CSS custom properties for container-scoped dynamic scaling */
  cssVars: Record<string, string>;
}

const BASE_WIDTH = 390;
const BASE_HEIGHT = 844;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/**
 * Pure, deterministic responsive sizing calculator for Web, Android Studio Emulators,
 * Capacitor/WebView, and React Native layouts.
 * Automatically adjusts buttons, artwork, padding, and scroll clearance to prevent
 * overlapping controls across small (320x568), standard (360x740 / 390x844),
 * large (412x915 Pixel Pro), and tablet screens.
 */
export function computeResponsiveLayout(
  viewportWidth: number,
  viewportHeight: number,
  pixelRatio = 2
): ResponsiveLayoutMetrics {
  const safeW = Math.max(280, Math.round(viewportWidth));
  const safeH = Math.max(520, Math.round(viewportHeight));
  const safeDpr = clamp(Number.isFinite(pixelRatio) ? pixelRatio : 2, 1, 4);

  let tier: DeviceTier;
  if (safeW >= 600) {
    tier = 'tablet';
  } else if (safeW >= 412 && safeH >= 740) {
    tier = 'large';
  } else if (safeW < 360 || safeH < 660) {
    tier = 'compact';
  } else {
    tier = 'standard';
  }

  const widthRatio = safeW / BASE_WIDTH;
  const heightRatio = safeH / BASE_HEIGHT;
  const scale = Number(clamp(Math.min(widthRatio, heightRatio * 1.04), 0.84, 1.16).toFixed(3));

  const horizontalPaddingPx =
    tier === 'compact' ? 12 : tier === 'tablet' ? 24 : tier === 'large' ? 18 : 14;
  const touchTargetPx = tier === 'compact' ? 44 : 48;
  const playButtonPx = Math.round(clamp(56 * scale, 48, 62));

  // Bound artwork by BOTH width and available height so scrubber + controls never overflow
  const maxContentWidth = tier === 'tablet' ? Math.min(460, safeW - horizontalPaddingPx * 2) : safeW - horizontalPaddingPx * 2;
  const artworkSizePx = Math.round(
    clamp(Math.min(maxContentWidth - 16, safeH * 0.34), 176, 312)
  );
  const lyricArtworkSizePx = Math.round(
    clamp(Math.min(maxContentWidth - 28, safeH * 0.27), 152, 248)
  );
  const bottomClearancePx = Math.round(clamp(124 * scale, 112, 144));

  const cssVars: Record<string, string> = {
    '--cadence-scale': String(scale),
    '--cadence-pad-x': `${horizontalPaddingPx}px`,
    '--cadence-touch-min': `${touchTargetPx}px`,
    '--cadence-play-btn': `${playButtonPx}px`,
    '--cadence-artwork-size': `${artworkSizePx}px`,
    '--cadence-lyric-artwork-size': `${lyricArtworkSizePx}px`,
    '--cadence-bottom-clearance': `${bottomClearancePx}px`,
  };

  return {
    width: safeW,
    height: safeH,
    pixelRatio: safeDpr,
    tier,
    scale,
    touchTargetPx,
    playButtonPx,
    artworkSizePx,
    lyricArtworkSizePx,
    horizontalPaddingPx,
    bottomClearancePx,
    cssVars,
  };
}

/**
 * Live React viewport hook for standalone mobile/Android deployments.
 * Listens to both window resize and visualViewport changes (e.g., Android keyboard / gesture bar).
 */
export function useCadenceViewport(): ResponsiveLayoutMetrics {
  const readMetrics = React.useCallback(() => {
    if (typeof window === 'undefined') {
      return computeResponsiveLayout(390, 844, 2);
    }
    const vv = window.visualViewport;
    const w = vv?.width ?? window.innerWidth;
    const h = vv?.height ?? window.innerHeight;
    return computeResponsiveLayout(w, h, window.devicePixelRatio || 2);
  }, []);

  const [metrics, setMetrics] = React.useState<ResponsiveLayoutMetrics>(readMetrics);

  React.useEffect(() => {
    const onResize = () => setMetrics(readMetrics());
    window.addEventListener('resize', onResize, { passive: true });
    window.visualViewport?.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.visualViewport?.removeEventListener('resize', onResize);
    };
  }, [readMetrics]);

  return metrics;
}
