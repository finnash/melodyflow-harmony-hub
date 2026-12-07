import {
  CADENCE_ACCENTS,
  CADENCE_THEMES,
  type AccentDefinition,
  type AccentId,
  type ThemeDefinition,
  type ThemeId,
} from './tokens';

export interface ResolvedSurfaceTheme {
  theme: ThemeDefinition;
  accent: AccentDefinition;
  dynamicEnabled: boolean;
  /** Subtle radial ambient tint derived from the active song's artwork when dynamicTheme is enabled */
  dynamicGlowOverlay: string;
  /** Slight atmospheric wash on the artist & home top region when dynamicTheme is enabled */
  dynamicHeaderTint: string;
  /** Computed active chip background honoring accent preset */
  activeChipBg: string;
  activeChipText: string;
  /** Computed active scrubber fill honoring accent when non-default */
  scrubberFill: string;
}

/**
 * Converts a 6-digit hex color to an rgba() CSS string.
 * Falls back cleanly to neutral slate if input is malformed.
 */
export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return `rgba(81, 148, 238, ${clampAlpha(alpha)})`;
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${clampAlpha(alpha)})`;
}

function clampAlpha(alpha: number): number {
  if (Number.isNaN(alpha)) return 0;
  return Math.max(0, Math.min(1, Number(alpha.toFixed(3))));
}

/**
 * Pure theme resolver used by all three Cadence screens and shell chrome.
 */
export function resolveCadenceTheme(
  themeId: ThemeId,
  accentId: AccentId,
  dynamicEnabled: boolean,
  artworkTintHex: string
): ResolvedSurfaceTheme {
  const theme = CADENCE_THEMES[themeId] ?? CADENCE_THEMES.neutral;
  const accent = CADENCE_ACCENTS[accentId] ?? CADENCE_ACCENTS.ocean;

  const dynamicGlowOverlay = dynamicEnabled
    ? `radial-gradient(circle at 50% 28%, ${hexToRgba(artworkTintHex, 0.32)} 0%, ${hexToRgba(
        artworkTintHex,
        0.1
      )} 46%, transparent 78%)`
    : 'none';

  const dynamicHeaderTint = dynamicEnabled
    ? `radial-gradient(ellipse at 50% 0%, ${hexToRgba(artworkTintHex, 0.22)} 0%, transparent 65%)`
    : 'none';

  return {
    theme,
    accent,
    dynamicEnabled,
    dynamicGlowOverlay,
    dynamicHeaderTint,
    activeChipBg: accent.activeChipBackground,
    activeChipText: accent.activeChipText,
    scrubberFill: accentId === 'ocean' ? theme.scrubberFillColor : accent.highlightHex,
  };
}

/**
 * Formats seconds into M:SS with zero-padded seconds for tabular alignment.
 */
export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(totalSeconds) ? totalSeconds : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
