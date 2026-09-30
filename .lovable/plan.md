# Bespoke responsive UI and kinetic lyrics

## Build
- Replace the app’s fixed phone-width presentation with a responsive shell: retain the focused mobile experience, expand content into balanced tablet columns, and use a luxury desktop composition with wider shelves, stronger spacing, and navigation/player placement that fills the screen without stretching text.
- Refine shared headers, section rhythm, music cards, profile areas, and onboarding/auth flows so alignment, hierarchy, controls, and empty space feel intentional at phone, tablet, and desktop sizes.
- Add an ambient artwork layer driven by the current track or relevant featured artwork. Use blurred, masked album imagery behind player and key headers with restrained opacity, readable foreground contrast, and reduced-motion support.
- Recompose the expanded player for larger screens: artwork and playback controls on one side, Sound/Lyrics content on the other; preserve the single-column mobile player and existing controls.
- Preserve Cadence’s warm black, brass, emerald, Instrument Serif, and Plus Jakarta Sans identity rather than introducing a new generic visual theme.

## Time-synced lyrics
- Return LRCLIB’s synced LRC text instead of discarding it, while keeping catalogue and plain-text fallbacks intact.
- Add a tested LRC parser that supports common minute/second/fraction timestamps, multiple timestamps per line, metadata rows, blank lines, and stable chronological ordering.
- Render synced lyrics as a kinetic timeline tied to the player position: smoothly center the active line, show it in crisp brass/foreground emphasis, and dim previous/upcoming lines.
- Make every timed line an accessible seek control; tapping or clicking it seeks playback immediately to that timestamp.
- Keep plain lyrics readable when synchronization is unavailable, and retain honest loading, unavailable, and error states.

## Verification
- Check Home, Search, Library, profiles, onboarding/auth, navigation, mini-player, and expanded player at phone, tablet, and desktop widths for clipping, overlap, spacing, and visual balance.
- Verify synced parsing, active-line transitions, automatic scrolling, tap-to-seek, track changes, paused playback, plain fallback lyrics, and unavailable lyrics.
- Confirm the preview builds cleanly and that the existing social privacy, playback source, offline shell, and mobile performance behavior remain unchanged.

## Technical details
- Keep visual colors and effects in semantic design tokens; use responsive React/Tailwind composition rather than hardcoded page-specific color values.
- Use the existing player position and seek API as the single source of truth, avoiding a second timer or audio engine.
- Avoid client-side image-color extraction and additional animation libraries; CSS masking, blur, and transitions provide the atmosphere with minimal battery and bundle impact.
