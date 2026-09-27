# Home friend activity

## Goal
Make friends’ presence and listening activity immediately understandable from the Home screen.

## Changes
- Add a **Buds live now** section near the top of Home for signed-in users.
- Show each accepted bud’s avatar, display name, username, online/idle/offline state, and useful last-seen time.
- When a bud is listening, show the Discord-style Cadence activity card with album art, song, artist, play/pause state, elapsed time, total duration, and live progress.
- Prioritize currently playing buds, then online/idle buds, then recently offline buds.
- Link each friend row to their full profile; show a compact empty state linking to Buds when nobody is connected.
- Keep signed-out Home unchanged and reuse the existing scoped live updates.

## Verification
- Check signed-out and signed-in Home states at mobile size.
- Confirm stale heartbeats display offline and last seen rather than falsely online.
- Confirm a friend starting, pausing, or changing a song updates Home without reloading.
- Confirm no layout overlap with the music shelves or bottom player.
