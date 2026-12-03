# Cadence

Cadence is a mobile-first music app with personalized discovery, full playback controls, synced lyrics, Shorts, accounts, friend presence, song sharing, and a native Android shell.

Live app: https://melodyflow-harmony-hub.lovable.app

## Build the Android APK

The complete GitHub-to-Android-Studio handoff is in [compilation.md](compilation.md). It covers the required Java 21 and Android SDK 36 setup, repository commands, private signing files, signed APK output, update verification, phone testing, and future version numbering.

Quick start from the repository root:

```sh
git clone <repository-url>
cd <repository-folder>
bun install --frozen-lockfile
bun run android:sync
```

Then open `android/` in Android Studio. To produce a signed update, configure the original private keystore using `android/keystore.properties.example` and follow the release guide. Never put the keystore or its passwords in GitHub.

## Web development

Requirements: Node.js 22 LTS or newer and Bun.

```sh
bun install --frozen-lockfile
bun run dev
```

The tracked `.env` contains publishable client configuration only. Private API credentials, service-role keys, session tokens, and signing passwords do not belong in the repository.

## Project map

- `src/`: React, TypeScript, TanStack Start, player, and product interface
- `android/`: permanent Capacitor Android project
- `native-web/`: bundled offline reconnect screen
- `capacitor.config.ts`: native app identity and published server URL
- `compilation.md`: canonical build and release instructions
- `ANDROID_RELEASE.md`: short signed-release checklist
- `PREMID.md`: optional desktop Discord activity setup
- `YOUTUBE.md`: official YouTube playback boundaries and setup status

PWABuilder is not part of the current build process.
