# Cadence — Product & Build Context

Single source of truth for the product, design, catalogue, and performance laws. Read
this before changing anything. `compilation.md` defines the current release sequence.
The existing anonymous build is the pre-V1 foundation; the real Version 1 includes
accounts, profiles, presence, buds, sharing, and rooms.

---

## 1. Product

**Name:** Cadence. One word, no compounds, no invented portmanteaus. Never rename to a
two- or three-word mashup.

**What it is:** a mobile-first music app. The latest Bollywood and Hollywood (plus
Punjabi, Tamil, Telugu, Marathi) releases, full-length, ad-free, instant playback, with
real audio control and a feed that learns taste.

**Delivery:** the web app runs inside the permanent Capacitor Android project. The
original PWABuilder package supplied the package identity and signing key, but
PWABuilder is no longer the release workflow. Web features update through publishing;
native services and permissions require a newly signed Android build. The APK bundles a
guarded offline/reconnect shell; offline song downloads remain a later native feature.

---

## 2. The music pipeline (validated, working)

This is the part that makes the app possible. It is tested, not theoretical.

**Catalogue source:** JioSaavn's internal JSON API (`https://www.jiosaavn.com/api.php`).
No key, no signup, no quota, no ads. Covers latest Hindi + English + regional, updated
by the label as releases drop, so "latest music" arrives with no work on our side.

**How a stream is resolved (`src/lib/saavn.server.ts`):**

1. Server calls the catalogue endpoint (`search.getResults`, `content.getTrending`,
   `song.getDetails`).
2. Each song carries `encrypted_media_url`. Decrypt with DES-ECB/PKCS7, key `38346591`
   (via `crypto-js`, which works in the edge runtime — Node's `createDecipheriv` does
   not).
3. Swap `_96.mp4` → `_320.mp4` for 320 kbps.
4. Return the resulting `https://aac.saavncdn.com/...` URL to the device.

**Why this scales to 10, 100, or 1000 listeners:** we never proxy audio. The phone
streams the bytes directly from the public CDN, which supports HTTP range requests
(verified: `206 Partial Content`) so playback starts on the first chunk. Our server only
moves small JSON payloads, and those are cached in memory for 10 minutes per query. Cost
stays effectively zero and no user's playback affects another's.

**Why CORS matters:** the CDN returns `Access-Control-Allow-Origin: *` (verified). That
is what allows the Web Audio graph — and therefore real 8D and EQ — instead of a plain,
uneffectable `<audio>` tag.

**Alternatives considered and rejected:**

| Option | Verdict |
| --- | --- |
| Spotify Web API | Cannot stream full tracks to our own player; needs each listener's own Premium account and its SDK. Wrong shape for this app. |
| YouTube / YouTube Music | Extracting audio streams violates their terms; also slow and fragile. |
| Deezer / Apple | Previews only (30s), or paid catalogue licensing. |
| Audius | Genuinely free and open (500k requests/month at no cost), but the catalogue is independent artists — almost no Bollywood or Hollywood chart music. Kept as a possible secondary shelf, not the main source. |
| Jamendo / Free Music Archive | Licensed indie only. Same catalogue problem. |
| Hosting our own audio | Impossible at catalogue scale, and unlicensed. |

**Honest limitation to keep in mind:** the JioSaavn endpoint is undocumented and
unofficial. It is right for a testing build used by you and ~10-100 testers. For a
public commercial launch (around v10-v12) the app needs a licensed catalogue deal or a
provider agreement — the player, UI and algorithm all stay; only
`src/lib/saavn.server.ts` gets swapped. Keep every catalogue call behind that one file so
the swap stays a one-file change.

---

## 3. Architecture

```
src/lib/music.ts             types, language + tag taxonomy (client-safe)
src/lib/saavn.server.ts      catalogue client + stream decryption (server only)
src/lib/music.functions.ts   server functions: getFeed, searchTracks, getShorts, getRadio
src/lib/player.tsx           audio engine + queue (React context)
src/lib/store.ts             on-device prefs, library, history
src/lib/recommend.ts         taste ranking
src/components/              TabBar, PlayerDock, TrackRow, Shelf
src/routes/                  welcome, index (Today), search, shorts, library, settings
```

**Audio engine.** One `<audio>` element → `MediaElementSource` → low-shelf (bass) →
high-shelf (treble) → `StereoPanner` → output. An oscillator drives the panner for 8D.
Modes: Normal (untouched), Warm, Wide, 8D. The graph is created on the first play gesture
(browsers require it) and every setting is applied live. `MediaSession` is wired so
lock-screen and notification controls work inside the APK.

**Recommendation algorithm (pre-V1 foundation, on-device, instant).** Score = language match (+3) +
recency of release (up to +3) + weighted artist affinity from play history and saved
songs (recent plays weigh more) − a penalty for songs already heard. It runs over pages
already fetched, so it adds no network latency. Selected mood tags drive which shelves
get requested at all. v2+ can move this server-side with co-listen data.

**Current pre-V1 state.** Preferences, library, and history live in `localStorage` per
device. Real Version 1 replaces this with authenticated Lovable Cloud identity and
migrates the device library/history once after sign-in.

---

## 4. Design law

Reference set (scanned from Apple App Store gallery screenshots): **Spotify, Apple Music,
YouTube Music, JioSaavn**. What was taken from them:

- Bottom tab bar, 5 items max, icon over a small label.
- Horizontally scrolling shelves of square artwork with a title and a quiet subtitle.
- Persistent mini player docked above the tabs; tap expands to a full-height now-playing
  screen with large artwork and a blurred artwork backdrop.
- Content-first: artwork is the colour, the chrome stays neutral.

### Palette and type

Warm ink-black background (`oklch(0.145 0.008 60)`), raised warm-charcoal surfaces, a
single brass accent (`oklch(0.79 0.126 78)`), hairline borders at 8-10% white.
Display face: **Instrument Serif**. Text face: **Plus Jakarta Sans**.

### Hard rules — do not violate

- Every colour, radius, shadow and font is a token in `src/styles.css`. Never write
  `text-white`, `bg-black`, or `bg-[#hex]` in a component.
- No neon. No purple/indigo gradients. No gradient-on-white hero. No glow effects.
- One accent colour only. Brass. Nothing competes with it.
- No rounded-everything. Cards `rounded-xl`, sheets `rounded-2xl`, pills are pills.
  Buttons are not blobs.
- Borders are hairlines, never 2px outlines.
- No emoji in the UI. No exclamation marks in copy.
- No light/dark toggle. The app is dark.
- Type scale is tight and deliberate: 30px page titles, 22px shelf titles, 15px body,
  13px secondary, 11px eyebrow labels. Do not invent new sizes casually.
- Copy is short, plain and confident. "Trending in Bollywood", not "🔥 Hottest tracks
  you'll absolutely love!!".
- Spacing rhythm: 20px page gutters, 32-36px between sections, 12-14px between cards.
- Every tap target is at least 40px. Respect `env(safe-area-inset-*)` everywhere.
- It should read like an app that has existed for a decade and was drawn by a
  professional — restrained, not decorated.

### Performance law

Speed is a feature, not an afterthought. Artwork is lazy-loaded at 500x500 and never
larger. Catalogue responses are cached server-side (10 min) and client-side by TanStack
Query. No heavy animation libraries. No layout that reflows while images load. No blocking
spinners where a skeleton will do. Keep the code plain — no clever abstraction layers, no
speculative complexity.

---

## 5. What the pre-V1 foundation already ships

- 3-step onboarding: name → languages → mood tags.
- **Today** — a personal "Made for you" mix plus trending and fresh shelves per chosen
  language and mood.
- **Search** — debounced, full catalogue, tap to play, mood shortcuts.
- **Shorts** — full-screen vertical snap feed; the centred card auto-plays as you scroll.
- **Library** — saved songs and recent plays, play-all.
- **Settings** — sound mode, bass, treble, 8D rotation speed, volume, auto-skip, shuffle,
  languages, moods, clear history, reset.
- Player: play/pause, next/previous, seek, shuffle, repeat one/all/off, auto-skip,
  4 sound modes, lock-screen controls, persistent mini bar + full now-playing sheet.
- Installable: manifest + icon set ready for PWABuilder → APK.

## 6. Superseded historical roadmap

The table below records the original numbering only. It is superseded by the four-set
real Version 1 plan in `compilation.md`; do not use these old version labels to schedule
new work.

| Version | Focus |
| --- | --- |
| v2 | Playlists (create, reorder, rename) and albums/artist detail pages |
| v3 | Lyrics, sleep timer, crossfade, gapless queue polish |
| v4 | Offline downloads + explicit offline mode (adds a guarded service worker) |
| v5 | Real accounts on Lovable Cloud; migrate the device library to the cloud |
| v6 | Cross-device sync, follow artists, release notifications |
| v7 | Server-side recommendations using aggregate listening data |
| v8 | Social: shared playlists, listening activity, share cards |
| v9 | Podcasts and radio stations |
| v10 | Licensing / provider migration behind `saavn.server.ts` |
| v11 | Hardening: analytics, crash reporting, rate limits, moderation, performance pass |
| v12 | Final: full authentication, billing if any, store-ready release |

## 6b. Android shell law (learned from the first APK test)

The first APK was a Trusted Web Activity, which exposed Chrome when signing verification
failed. Cadence now uses a permanent Capacitor Android project. The following identity
rules remain mandatory for upgrade continuity and any verified web association:

- `public/.well-known/assetlinks.json` must always exist and must always carry the
  SHA-256 fingerprint of the **same** signing key (`signing.keystore` from the
  original PWABuilder package). A new key silently reverts the app to a browser tab.
- The manifest's `background_color` and the icon PNG backgrounds must be the exact
  same value (`#191713`). The TWA splash centres the icon on `background_color`; any
  difference shows up as a visible square and ruins the first screen.
- Icons in `public/icons/` are generated from `src/assets/cadence-icon.png` on the
  matching background: 192, 512, maskable 512, and a 1024 splash source.
- What a publish updates: screens, logic, catalogue, profiles, social features, and most
  player behavior. Native permissions, services, push, widgets, launcher, splash, and
  orientation require a higher signed Android build.

## 6c. Battery law

Never route audio through Web Audio unless a setting actually changes the sound. An
`AudioContext` blocks Android's hardware audio offload path, which heats the device on
long listens. Normal mode with flat EQ plays on a bare audio element; the graph is
built lazily on first use of Warm/Wide/8D or a non-zero EQ trim, the 8D oscillator
runs only while a spatial mode is engaged, and the context is suspended on pause.
Playback progress updates once per second — never per `timeupdate` event.

See `feedback.md` for the test log, `features.md` for the real Version 1 feature spec,
and `compilation.md` for the four-set sequence and signed APK checkpoint.

## 7. Working agreements

- Change the catalogue only in `src/lib/saavn.server.ts`.
- Add UI only with existing tokens; if a token is missing, add it to `src/styles.css`
  first.
- Never ship placeholder art or lorem copy.
- Never add ads, upsells, or paywalls.
- Keep every new screen mobile-first at 390x844 and verify nothing sits under the tab bar
  or mini player.
