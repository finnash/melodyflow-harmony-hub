# Discord-style listening status

## Goal
Make live song activity an unmistakable part of every Cadence profile, similar to Discord's activity panel.

## Changes
- Add a dedicated **Listening to Cadence** activity block on compact bud cards, full bud profiles, and the user's own profile.
- Show album artwork, song title, artist, animated playing indicator, elapsed/total time, and a progress bar.
- Derive live progress from the shared playback timestamp so another device sees the song advance in near real time.
- Clearly distinguish **playing**, **paused**, and **last played** states.
- Treat stale heartbeats as offline and show a useful last-seen label instead of a misleading online state.
- Keep realtime subscriptions scoped and cleaned up so status changes appear promptly without duplicate connections.

## Verification
- Confirm the app compiles cleanly.
- Check the profile layouts at mobile size and confirm no text or controls overlap.
- Verify activity updates when playback starts, pauses, seeks, and changes tracks.
