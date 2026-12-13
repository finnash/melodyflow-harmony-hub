import { useEffect } from "react";
import { extractArtworkTint } from "@/lib/artwork-color";
import { usePlayer } from "@/lib/player";
import { setDynamicArtworkTint, usePrefs } from "@/lib/store";

/**
 * Extracts dominant artwork colors from the active playing track when Dynamic Theme
 * is enabled, updates CSS dynamic glow variables live, and renders the subtle radial
 * cover-art wash globally across every screen.
 */
export function AmbientArtwork() {
  const { current } = usePlayer();
  const { prefs } = usePrefs();
  const dynamicEnabled = Boolean(prefs.dynamicTheme);
  const artworkUrl = current?.image;

  useEffect(() => {
    let cancelled = false;
    if (!dynamicEnabled || !artworkUrl) {
      setDynamicArtworkTint("#4E8EE9");
      return;
    }
    void extractArtworkTint(artworkUrl).then((hex) => {
      if (!cancelled) {
        setDynamicArtworkTint(hex);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [dynamicEnabled, artworkUrl, prefs.theme, prefs.accent]);

  if (!dynamicEnabled || !artworkUrl) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] transition-all duration-700"
      style={{
        backgroundImage:
          "var(--cadence-dynamic-glow, none), var(--cadence-dynamic-header, none)",
      }}
    />
  );
}
