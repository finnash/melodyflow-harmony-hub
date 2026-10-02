# Lyrics visibility and personal Home mixes

## Build
- Rework the synced-lyrics panel into a distinct translucent music card with a fixed, responsive viewport and safe top/bottom breathing room.
- Replace offset-based scrolling with container-relative centering so the active lyric always remains visibly centered after playback advances or a lyric is tapped.
- Keep the active line bright brass/white, soften nearby lines, reduce abrupt dimming, and use the app’s clean sans-serif typography with motion-reduction support.
- Refine the seek bar with a clearer played track and polished thumb while preserving direct scrubbing and current time labels.
- Make Home recommendations materially user-specific: heavily weight recent listening, saved artists, chosen languages and moods; diversify repeated artists; exclude recently played songs where alternatives exist; and rotate fresh candidates without changing during one browsing session.

## Verification
- Start real playback, open synced lyrics, seek across early/middle/late lines, and confirm the highlighted line stays inside the visible card without manual scrolling.
- Check the lyrics card and seek bar on phone and desktop sizes, including reduced-motion behavior and plain-lyrics fallback.
- Seed two different listening profiles and confirm their Made for You ordering and songs differ.
- Confirm playback, search, lyrics loading, and the preview build remain healthy.

## Technical details
- Use the lyric scroller’s own coordinates and `scrollTo` target instead of document-relative offsets.
- Keep the current audio engine and catalogue source; personalization remains lightweight over the fetched playable catalogue.
