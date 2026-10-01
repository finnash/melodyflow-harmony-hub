# Player, lyrics, search, and Home cleanup

## Changes
- Remove the entire **Buds live now** block from Home, including its demo listener.
- Make lyrics the default content below the song controls.
- Move Sound modes into a compact secondary control that does not replace or sit above lyrics.
- Remove the oversized lyric top/bottom space and use a stable, bounded lyric viewport.
- Smooth synchronization by scrolling only when the active line changes, avoiding repeated browser scroll competition, and using softer opacity/position transitions.
- Use the app’s clean sans-serif face for lyrics with balanced line height and weight.
- Replace the generic paper-plane send symbol with a more distinctive forward/share mark everywhere songs are sent.
- Broaden search across song, artist, album, and exact-title intents, merge more catalogue pages, improve recording ranking, and return more unique playable matches.

## Limits
- Search will remain on the existing playable catalogue source. No provider can guarantee every commercially released song, so missing recordings outside that catalogue cannot be added safely by mixing unlicensed hosts.

## Verification
- Check Home without Buds Live at phone and desktop widths.
- Open a song and confirm lyrics appear first, use compact spacing, animate smoothly, and remain tappable for seeking.
- Confirm Sound remains reachable without displacing lyrics.
- Search several well-known Hollywood, Bollywood, and regional title/artist combinations and confirm broader playable results.
- Confirm the app builds without errors.
