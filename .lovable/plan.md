# Upgrade Bud activity, profiles, catalogue, and lyrics

## Build
- Replace the current stacked Home friend cards with a compact, music-first live rail that clearly shows a demo friend, presence, last seen, and current-track progress while real accepted friends load.
- Refine the friend profile into a stronger music identity view with impactful presence, live listening, score/taste/streak, status, and song-of-the-day hierarchy.
- Make Home recommendations change by listening history, saved tracks, selected languages/tags, recency, and session variety rather than repeating static ordering.
- Improve catalogue coverage by querying broader catalogue intents and merging/deduplicating results; keep playback on the existing licensed public source rather than combining unreliable stream hosts.
- Add a lyrics fallback provider path so missing catalogue lyrics can be matched by title, artist, album, and duration, with clear unavailable/error states.

## Safety and verification
- Real activity remains limited to accepted friendships and protected presence data; the demo is visibly fictional and contains no private data.
- Verify mobile Home/profile layouts, recommendation variation, catalogue search coverage, lyrics fallback, and app health.
- Audio rooms remain deferred.

## Technical details
- Preserve the current TanStack Start, Lovable Cloud, player, and server-function architecture.
- Use server-side fetches and timeouts for external catalogue/lyrics calls, then normalize all responses into existing track/lyrics shapes.
