<p align="center">
  <img src="./public/icons/icon-512.png" alt="Cadence Logo" width="128" height="128" />
</p>

<h1 align="center">Cadence</h1>

<p align="center">
  <strong>Personalized, ad-free music streaming for web and Android — built with TypeScript, React 19, TanStack Start, Web Audio, Supabase, and Capacitor 8.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-3.1.0%20(Build%204)-4E8EE9?style=flat-square" alt="Version 3.1.0" />
  <img src="https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/Capacitor-8-119EFF?style=flat-square&logo=capacitor&logoColor=white" alt="Capacitor 8 Android" />
  <img src="https://img.shields.io/badge/Supabase-Auth_%26_Social-3FCF8E?style=flat-square&logo=supabase&logoColor=white" alt="Supabase" />
</p>

<p align="center">
  Live Web App: <a href="https://melodyflow-harmony-hub.lovable.app">https://melodyflow-harmony-hub.lovable.app</a>
</p>

---

## Overview

**Cadence** (`app.lovable.melodyflow_harmony_hub.twa`, current Android release `v3.1.0` / `versionCode 4`) is a mobile-first music player combining personalized multi-language discovery, global and regional charts, synced lyrics, private offline downloads, listening analytics, live dynamic theming, social listening presence, and a native Android foreground media shell.

---

## Current UI Showcase (`v3.1.0`)

<table align="center">
  <tr>
    <td align="center" width="33%">
      <img src="./docs/screenshots/01-home.png" alt="Home Screen" width="230" /><br />
      <strong>Home</strong><br />
      <sub>Hero slideshow, New Release Alerts, Recently Played & curated mixes</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/02-explore.png" alt="Explore Screen" width="230" /><br />
      <strong>Explore</strong><br />
      <sub>Global/US/UK/Viral charts, regional Trending Songs, Artists & Moods</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/03-full-chart.png" alt="Full Chart View" width="230" /><br />
      <strong>Full Chart</strong><br />
      <sub>Top 50 ranked chart with Play #1, Shuffle & one-tap playlist actions</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/screenshots/04-library.png" alt="Library Screen" width="230" /><br />
      <strong>Library</strong><br />
      <sub>Custom playlists, Liked Songs, private Offline Saved Songs & Recently Played</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/05-player-lyrics.png" alt="Now Playing Lyrics Player" width="230" /><br />
      <strong>Lyrics Player</strong><br />
      <sub>Swipe-up full-screen lyrics, 3-dot actions, Sleep Timer & Up Next queue</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/06-profile.png" alt="Profile Screen" width="230" /><br />
      <strong>Profile</strong><br />
      <sub>Monthly listening hours, daily streak, liked count & weekly Top Artist</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="./docs/screenshots/07-themes.png" alt="Color Themes Screen" width="230" /><br />
      <strong>Color Themes</strong><br />
      <sub>Neutral, Aura, Noir & Forest palettes, 5 accents & live Dynamic Theme</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/08-settings.png" alt="Settings Screen" width="230" /><br />
      <strong>Settings</strong><br />
      <sub>Crossfade, Gapless, Normalize Volume, Sleep Timer, Fidelity & Privacy</sub>
    </td>
    <td align="center" width="33%">
      <img src="./docs/screenshots/09-welcome.png" alt="Onboarding Welcome Screen" width="230" /><br />
      <strong>Onboarding</strong><br />
      <sub>Taste, language & artist personalization before first playback</sub>
    </td>
  </tr>
</table>

---

## Languages & Technology Stack

| Layer | Languages & Technologies | Purpose in Cadence |
| --- | --- | --- |
| **Application & UI** | **TypeScript**, **TSX**, **React 19** | All screens, interactive sheets, gesture lyrics player, theme engine, and state hooks |
| **Routing & Server Functions** | **TanStack Start**, **TanStack Router**, **TanStack Query**, **Nitro** | File-based SSR/client routing, catalogue resolution (`createServerFn`), lyrics fetching, and caching |
| **Styling & Design System** | **CSS**, **Tailwind CSS v4**, **Motion** | Glassmorphic surfaces, smooth animated transitions, and live CSS custom-property tokens (`Neutral`, `Aura`, `Noir`, `Forest`) |
| **Audio Engine** | **HTML5 Audio (Dual Deck)**, **Web Audio API** | Dual-deck Crossfade, Gapless pre-buffering, `DynamicsCompressorNode` loudness normalization, 2-band EQ (`Bass`/`Treble`), `Wide` stereo & `8D` LFO panning |
| **Offline Storage** | **IndexedDB**, **Web Storage (`localStorage`)** | Sandboxed in-app audio blob caching (`cadence-offline-v1`) playable exclusively inside Cadence |
| **Native Android Shell** | **Java**, **XML**, **Gradle**, **Capacitor 8** | `CadenceMediaService` notification/lock-screen controls, `NativeMediaPlugin` Dice Shuffle, `@capacitor/network`, `@capacitor/browser`, `@capacitor/app` deep-link auth |
| **Offline Fallback** | **HTML**, **CSS**, **JavaScript** (`native-web/`) | Bundled native reconnect screen if the remote app URL is unreachable offline |
| **Auth & Social Sync** | **Supabase** (PostgreSQL + Auth) | Optional sign-in, friend presence (`Buds`), song inbox sharing, and profile sync |

---

## Key Features

### 1. Personalized Discovery & Vibe-Aware Radio
- **Multi-Signal Home Feed (`src/lib/music.functions.ts`, `src/lib/recommend.ts`):** Combines selected languages, mood tags, completion/skip engagement telemetry, and listening history across `For You`, `Browse`, `Playlists`, and `Radio`.
- **Vibe & Tempo Differentiation (`classifyVibe`, `vibeSimilarityScore`):** Analyzes acoustic/slow vs. groovy vs. high-energy signals and filters duplicate song titles/covers so `Up Next` radio evolves naturally across artists instead of looping keyword matches.
- **Explore & Top 50 Charts (`src/routes/search.tsx`):** Interactive `Top 50 Global`, `Top 50 US`, `Top 50 UK`, `Top 50 Japan`, and `Viral 50 World` charts, clickable **Artists to Follow** linking directly to `/artist/$artistId`, personalized **Browse Moods** stations, and multi-entity search.

### 2. Dual-Deck Audio Player, Lyrics & Sleep Timer
- **Real Crossfade (`Off / 3s / 6s / 12s`) & Gapless Playback (`src/lib/player.tsx`):** Pre-buffers the next track on a standby `<audio>` deck and smoothly crossfades or switches instantaneously at `0ms` gap.
- **Normalize Volume & Sound Controls:** Web Audio `DynamicsCompressorNode` loudness leveling paired with `Normal / Warm / Wide / 8D` presets, custom `Bass`/`Treble` sliders, and adjustable `8D` rotation speed.
- **Sleep Timer (`15m / 30m / 45m / 60m / End of Track`):** Accessible from both **Settings** and the **Now Playing** 3-dot menu, with a smooth 10-second fade-out before pausing playback.
- **Swipe-Up Synced Lyrics (`src/components/PlayerDock.tsx`):** Inline live lyric preview expands smoothly into a full-screen synced reader on swipe up.

### 3. Library & Private In-App Offline Downloads
- **Playlists & `Liked Songs` Insider View (`src/routes/library.tsx`):** `Liked Songs` and custom user playlists share a consistent card & detail layout (cover mosaic, `Play All`, `Add Songs`, `Shuffle`, per-row controls).
- **Private Offline `Saved Songs` (`src/lib/offline-cache.ts`):** Downloads tracks into Cadence's sandboxed IndexedDB store (`cadence-offline-v1`) so downloaded songs remain internal to Cadence and play with zero internet access, while **Recently Played** tracks stay cleanly separated.
- **Streaming Fidelity & Wi-Fi Enforcement (`src/lib/audio-quality.ts`):** Real bitrate selection (`Standard 96k`, `High 160k`, `320k Max` AAC) plus Capacitor network checks to block cellular downloads when **Download on Wi-Fi Only** is enabled.

### 4. Listening Analytics, Dynamic Themes & Privacy
- **Profile Metrics Engine (`src/lib/listening-stats.ts`):** Tracks active playback seconds per local calendar day and artist to calculate **This Month** hours, consecutive **Daily Streak** days, **Liked Tracks**, and **Top Artist · #1 this week**.
- **Live Dynamic Theme (`src/lib/artwork-color.ts`, `src/components/AmbientArtwork.tsx`):** Samples dominant luminous colors from the currently playing cover art and updates CSS radial ambient glow variables across all screens in real time.
- **New Release Alerts & Private Session:** Surfaces dismissible **New Release Alert** cards on Home for fresh drops by followed/favorite artists, while **Private Session** pauses local listening history, recommendations, and Supabase friend presence broadcasts.

### 5. Native Android Experience (`android/`)
- **Rich Media Notification & Dice Shuffle (`CadenceMediaService.java`, `NativeMediaPlugin.java`):** Lock-screen artwork, live playback progress, repeat mode toggle, and a **Dice Shuffle** notification action that works with both active custom playlists and Liked Songs.

---

## Quick Start

### Web Development

Requirements: **Node.js 22 LTS+** (or **Bun**)

```sh
git clone https://github.com/finnash/melodyflow-harmony-hub.git
cd melodyflow-harmony-hub
npm install
npm run dev
```

To create a production build and run type-checking:

```sh
npx tsc --noEmit
npm run build
```

### Android APK Build

1. Install dependencies and sync Capacitor plugins & `native-web/` assets:

```sh
npm install
npm run android:sync
```

2. Build via Gradle (requires **JDK 21** and **Android SDK Platform 36** — see [compilation.md](compilation.md) for signing keystore instructions):

```sh
cd android
./gradlew assembleRelease
```

---

## Project Structure

- `src/routes/`: Application screens (`index.tsx` Home, `search.tsx` Explore, `library.tsx`, `profile.tsx`, `themes.tsx`, `settings.tsx`, `artist.$artistId.tsx`, `welcome.tsx`, `auth.tsx`, `_authenticated/`)
- `src/components/`: Shared UI & bridges (`PlayerDock.tsx`, `TabBar.tsx`, `AmbientArtwork.tsx`, `SocialPresenceBridge.tsx`, `NativeAuthBridge.tsx`)
- `src/lib/`: Core audio player (`player.tsx`), offline IndexedDB cache (`offline-cache.ts`), listening telemetry (`listening-stats.ts`), recommendation engine (`recommend.ts`), artwork color extraction (`artwork-color.ts`), bitrate & Wi-Fi guards (`audio-quality.ts`), release alerts (`release-alerts.ts`), and local store (`store.ts`)
- `src/design-system/`: Multi-theme tokens (`tokens.ts`), theme resolver (`themeEngine.ts`), and responsive viewport scaling (`responsive.ts`)
- `android/`: Permanent Capacitor Android project (`CadenceMediaService.java`, `NativeMediaPlugin.java`, icons, and splash assets)
- `native-web/`: Offline fallback web bundle synced into Android assets
- `docs/screenshots/`: Live mobile UI screenshots displayed in this README
- [compilation.md](compilation.md) & [ANDROID_RELEASE.md](ANDROID_RELEASE.md): Full Android Studio & signed APK release guides
