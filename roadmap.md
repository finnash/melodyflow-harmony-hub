# Cadence work roadmap

- [x] Remove the Community releases shelf from Home while keeping the Dith cover searchable and available on its artist page.
- [x] Complete the safe GitHub clone-to-APK handoff and verify a release signed with the original key.

- [x] Add uploaded Main Rahoon Ya Na Rahoon cover credited to Dith, cassette artwork, searchable normal playback, shared song link, and first Home position for 24 hours.
- [ ] Complete and verify cover lyric timing for the final verses. First verses have recording-specific cues; final verses require reliable transcription or a user-supplied timed lyric file.

- [x] Add official YouTube playback in Search with safe audio handoff and song-link input.
- [ ] Connect official YouTube search for missing songs. Blocked on a YouTube Data API credential.

- [x] Prepare the shared playback marker, PreMiD activity template, configuration script, tests and PREMID.md installation/submission guide.
- [x] Configure the PreMiD activity with the supplied public Application ID and author user ID, using the published Cadence icon.
- [ ] Activate and verify Cadence in Discord through PreMiD. Blocked on loading the activity in the user’s desktop extension and testing Discord. Public store submission also requires a wide thumbnail, reviewer approval and free-host eligibility confirmation.

- [ ] Add a maximum of four minimal Home friend circles with status popovers and double-tap profile navigation.
- [ ] Refresh own and friend profiles with the clean player visual pattern.
- [ ] Replace text-based startup with a drawn-logo cinematic reveal.
- [ ] Later: replace discovery charts with Spotify-sourced rankings and investigate legal playable catalogue matching. Blocked on chart access and playback licensing; names alone are not playable tracks.
- [ ] Later: Windows/macOS desktop app, synchronized accounts and secure QR sign-in. Deferred by user.

- [x] Upgrade Search with platform-ranked Global discovery, India Superhits, hourly cached refreshes, artwork browse cards, and polished search controls.

- [x] Upgrade the player with a compact synced lyric, a preview below controls, an expandable full lyrics view, and polished playback buttons.
- [ ] Verify the updated lyric summary and full timeline during live audio playback. Blocked in the test browser: catalogue streams did not begin playback and the tested recordings returned plain or unavailable lyrics.

- [x] Refresh download Home captures, add moving lyrics and fictional profile previews, and replace generic store icons with recognizable download badges.

- [x] Add a guarded offline app shell so Cadence opens without internet and shows a branded reconnect state.
- [x] Make Shorts settle one card at a time and prevent intermediate tracks from autoplaying during fast swipes.
- [x] Complete a mobile battery, CPU, rendering, and network pass; fix confirmed regressions.
- [x] Document the permanent Android package/signing workflow and the TWA versus native boundary.
- [ ] Current build: Enable Lovable Cloud and add email/Google authentication with two private test accounts.
- [ ] Current build: Build account onboarding, atomic username claims, avatar upload, and compact/full profiles using the approved Legacy Room direction.
- [ ] Current build: Refine signup and username claiming, allow username/display-name edits, and use modern profile-name typography.
- [ ] Current build: Build realtime online/idle/offline presence, last seen, live now-playing, song of the day, stats, and badges.
- [ ] Current build: Make presence visually meaningful and fix now-playing visibility across accounts.
- [ ] Current build: Build buds, song-only sharing, approval cards with three-day expiry, score, and taste score.
- [ ] Current build: Improve share/send UI, add a lyrics view, and add subtle opt-out touch sounds for key actions.
- [ ] Set 4: Build rooms, 15-second invites, synchronized controls, and room chat.
- [ ] Add native background notifications, lock-screen presentation, widgets, and offline downloads after the feature baseline.
- [ ] Verify online, offline, Shorts, notification controls, and heat on a signed Android device build. Blocked until the project is opened and signed in Android Studio.
- [ ] Publish only after the user approves and requests it.
- [x] Current build: Finish Discord-style live listening cards with shared playback progress and reliable post-login sync.
- [x] Current build: Make touch sounds consistent on intended controls without random or silent taps.
- [x] Personalize Home mixes from recent artists, saved music, languages, tags, recency, and variety.
- [x] Expand catalogue query coverage while retaining one reliable playback source, and add two lyrics fallbacks.
- [x] Expand the mobile-first interface for tablet and desktop with ambient current-track artwork and balanced onboarding.
- [x] Add LRCLIB time-synced kinetic lyrics with active-line scrolling and tap-to-seek.
- [x] Remove Buds Live from Home, make lyrics the player default, refine lyric motion/spacing, relocate Sound, and broaden search coverage.
- [x] Keep the active synced lyric centered inside a dedicated lyrics card, polish seeking, and strengthen per-user Home mixes.
- [x] Enlarge the mobile lyrics stage and refine the five-tab navigation into a floating glass dock.
- [x] Add a brief animated Cadence logo launch screen with a seamless native splash handoff.
- [x] Add a public Android download landing page with real app screens, glass navigation, and essential legal pages.
- [x] Enable full MediaSession metadata, position state, and transport controls across browsers and the Android app while preserving native updates.
- [x] Add a curated major-version log and honest platform status section to the download page, and make “Get Cadence” return to the hero top.

- [x] Artist pages (popular, releases, albums, all songs, fans also like) + artist search + "original not available" note
- [ ] Private log of searches with missing originals (deferred)
- [x] Shorts: endless taste-based feed, 30s hook previews, play full song, smoother snapping
- [ ] Shorts video previews (needs decision: official YouTube embeds vs artwork)

## Requested Dec 6
- [x] Count searchable catalogue songs; compare with major apps; explain full-catalogue path (licensing assumed solved)
- [x] Generate 3-4 alternative UI/branding concept images (no app UI change)

## Current design alignment
- [ ] Restore the artwork-led player and its dedicated full-screen synced lyrics.
- [ ] Align Library, Search and own/friend Profile with the supplied AI Studio theme and comfortable phone sizing.
- [ ] Enlarge undersized Home controls and content, then verify phone and desktop navigation and playback.

## Account and Android update, 12 December
- [ ] Refresh sign-in with the current logo and theme, including Google and email.
- [ ] Add verified Android sign-in return links and validate web account flow.
- [ ] Preserve guest likes and require sign-in for playlist creation everywhere.
- [ ] Replace launcher and web icons and document publish versus APK rebuild.

- [ ] Refresh welcome and account onboarding with current branding, visual music choices and artist selection; verify before publishing.
