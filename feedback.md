# Cadence — Test Feedback Log

Everything observed while testing the installed APK build (v1), with the diagnosis
for each item. This file is append-only: every future test round gets a new dated
section. Nothing here is deleted once fixed — it is marked `FIXED` with the reason.

---

## Round 1 — 14 Sep 2026, installed APK (PWABuilder, Android)

### 1. Search misses obvious songs — OPEN (catalogue limitation, not a bug)

**Observed:** searching "Despacito" or "Shape of You" (Ed Sheeran) returns results,
but never the original recordings. Other searches work. This raises the fear that
many known songs will silently be missing.

**Diagnosed:** verified directly against the catalogue endpoint. The search index we
query returns, for these queries, only cover versions, karaoke tracks, instrumental
re-recordings, lo-fi edits and remixes by small distributors. Searching
"Bruno Mars" returns 277 results, every one of them a karaoke or piano cover.
The original major-label western recordings are **not exposed to the search index**
for an unauthenticated client in this region, even though the same catalogue's
trending/editorial endpoints *do* return real originals (The Weeknd — Blinding
Lights, Kendrick Lamar & SZA — All The Stars, Bruno Mars & Lady Gaga — Die With A
Smile). Bollywood and regional search is unaffected and returns originals correctly.

**So there are two separate problems:**

- **Ranking pollution (fixable now):** even where originals exist, karaoke and cover
  uploads outrank them. Fixed in this round with a relevance re-ranker that demotes
  titles/albums matching karaoke, instrumental, cover, tribute, made-popular-by,
  nightcore, slowed, 8D, lo-fi, remix, bass-boosted, ringtone, and boosts exact
  title matches and artist-name matches. Search also now reads more pages and
  merges the autocomplete index, so more real results are available to rank.
- **Western majors missing from search (needs a second source):** cannot be fixed by
  code against this provider. Real options, honestly:
  1. Add a second catalogue for English-language search. Every free option
     (Deezer, Apple, Spotify) gives metadata plus 30-second previews only, so it
     cannot serve full playback.
  2. Build our own editorial index: crawl the provider's charts, playlists, albums
     and artist pages (which *do* contain the majors), cache that server-side, and
     search it locally alongside the live API. This widens Hollywood coverage
     without a new provider. **Recommended next step.**
  3. Licensed provider deal (the v10 plan). The only permanent answer for a public
     launch.

  Nothing about the app changes for options 2 or 3 — the catalogue stays behind
  `src/lib/saavn.server.ts`.

### 2. Browser URL bar visible in the app header — FIXED

**Observed:** the installed app shows `…-harmony-hub.lovable.app` with a share icon
and a Chrome menu at the top. It reads like a sandboxed browser, not an app.

**Diagnosed:** the APK is a Trusted Web Activity. A TWA only hides browser UI when
Android can cryptographically verify that the app and the website belong to the same
owner. That check fetches `https<domain>/.well-known/assetlinks.json` and matches the
APK's signing certificate fingerprint. That file did not exist, so verification
failed and Android silently downgraded the app to a Custom Tab — which is exactly
what a URL bar plus share/menu icons means.

**Fixed:** `public/.well-known/assetlinks.json` now serves the fingerprint from the
uploaded signing key (`app.lovable.melodyflow_harmony_hub.twa`,
`60:FC:98:…:3D:B1`). Requires a publish, then a reinstall of the APK to re-run
verification.

### 3. Page-load progress bar on open — FIXED (same root cause)

**Observed:** opening the app draws a loading line across the top, like a web page
being fetched.

**Diagnosed:** that progress bar is Chrome Custom Tab chrome. It is not something the
web app draws and cannot be hidden by CSS. It disappears with item 2.

### 4. Chrome badge on the media notification — FIXED (same root cause)

**Observed:** the now-playing notification in the shade shows a small Chrome logo
badge, implying Chrome is playing the music rather than Cadence.

**Diagnosed:** in a Custom Tab the media session is owned by Chrome, so Android
badges the notification with Chrome's icon. In a verified TWA the notification is
owned by the app and badged with the app icon. Fixed by item 2. Media metadata was
also upgraded to publish artwork at 96/192/256/384/512 so the notification and lock
screen always have a sharp image.

### 5. Splash screen is a small square logo, not full screen — FIXED

**Observed:** the first screen after tapping the icon shows a visible square tile
containing the logo, sitting on a slightly different background.

**Diagnosed:** the TWA splash screen centres the manifest icon on
`background_color`. Our icon PNG had its own dark background baked in at a slightly
different value, so the tile's edges were visible as a square. The icon was also not
generated at the sizes the splash uses.

**Fixed:** icons regenerated so their background matches `background_color`
(`#191713`) exactly, a full-bleed maskable icon added, and `background_color` and
`theme_color` aligned across the manifest and the head tags. The square edge is now
invisible, so the splash reads as a full-screen brand screen. Needs an APK rebuild
(the splash image is baked into the APK at build time).

### 6. Device heated up during long playback at full volume — FIXED (mitigated)

**Observed:** phone became warm after playing songs at full volume, which it does not
usually do.

**Diagnosed:** four separate causes, in order of impact.

1. **Web Audio was always on.** An `AudioContext` with two filters, a stereo panner
   and a permanently running oscillator was created on the first play regardless of
   sound mode. Routing audio through Web Audio blocks Android's hardware audio
   offload path, so decoding and mixing run on the CPU with the screen-off wake
   locks held. This is the big one.
2. **Oscillator ran even in Normal mode** with depth at zero — pure wasted cycles.
3. **`timeupdate` re-rendered the whole app about four times a second**, so the
   entire React tree (feed shelves included) reconciled continuously during
   playback.
4. **Custom Tab overhead** — a full browser process rather than a TWA (item 2).

**Fixed:** Web Audio is now built only when a non-Normal mode is actually selected —
Normal playback is a bare audio element on the hardware path. The oscillator only
runs while a spatial mode is active, the audio context is suspended while paused,
and position updates are throttled to once per second so the tree stops churning.

---

## How updates reach the installed app

Worth recording because it changes how testing rounds work.

- **App content (screens, logic, catalogue, search, player):** lives on the web. The
  APK loads it over the network, so pressing **Publish** in Lovable is enough. Users
  see the new version on the next app launch. No rebuild, no reinstall, no store
  update.
- **Shell-level things baked into the APK:** app name, package name, launcher icon,
  splash screen image and colours, orientation, and the signing key. Changing any of
  these needs PWABuilder to be re-run and the APK reinstalled.
- **This round needs both:** publish (for the code and the assetlinks file) and one
  APK rebuild + reinstall (for the corrected splash and icons, and to re-run the
  TWA verification that removes the URL bar).
- **Always reuse the same signing key** (`signing.keystore` from the uploaded
  package). A new key changes the fingerprint, breaks assetlinks verification, and
  brings the URL bar straight back.

---

## Round 2 — 17 Sep 2026, permanent Android migration

### 1. Fresh PWABuilder APK brought the URL bar back — REPLACED

**Observed:** rebuilding from the public URL generated another APK with the URL bar,
Chrome menu and browser loading state.

**Diagnosed:** every fresh PWABuilder run generated a different signing certificate.
The public verification file correctly trusts the original certificate, so Android
rejected the new certificate and opened a Chrome Custom Tab. Website changes cannot
repair a mismatched APK certificate.

**Resolution:** Cadence now has a permanent Capacitor Android project using the
existing package ID. PWABuilder is removed from the release workflow. Every release
increments one version code and is signed with the original private keystore, making
it an upgrade to the same installed app.

### 2. Offline launch exposed Chrome's website error — FIXED IN NATIVE PROJECT

**Observed:** launching without internet showed a website failure and browser UI.

**Resolution:** the APK now bundles a local Cadence reconnect screen. A controlled
offline cache also retains previously visited app screens after first online use.
Neither path opens Chrome. Offline audio remains reserved for the download feature.

### 3. Fast Shorts scrolling skipped multiple tracks — FIXED

**Observed:** a quick swipe across two or three cards started intermediate tracks.

**Resolution:** autoplay now waits 220ms for the scroll position to settle. Off-screen
cover art is lazy-decoded, the blurred full-screen duplicate image was removed, and
off-screen cards use rendering containment to reduce heat and battery work.

### 4. Playback ownership and heat follow-up — IMPROVED

The native build now owns its Android media service and Cadence-branded notification,
while the web player remains the only audio source. Playback resources are closed on
teardown, Normal mode stays outside Web Audio, and Shorts no longer rebuilds its
observer on every progress update.
