# Cadence Android release checklist

Read [compilation.md](compilation.md) for the complete clone, Android Studio, SDK, signing, build, testing, and version-advancement guide. This file is the short release checklist.

## Permanent identity

- Package ID: `app.lovable.melodyflow_harmony_hub.twa`
- Original key alias: `my-key-alias`
- Current native baseline: `versionName "2.0.0"`, `versionCode 2`
- Signing identity: the original `signing.keystore` from the owner's first package

Never regenerate the key, change the package ID, reuse a distributed version code, or return to PWABuilder. Keep the original signing ZIP backed up in at least two private locations.

## Private local setup

1. Install Android Studio, JDK 21, Android SDK 36, and Build-Tools 36.0.0.
2. From the repository root, run `bun install --frozen-lockfile` and `bun run android:sync`.
3. Copy `android/keystore.properties.example` to `android/keystore.properties`.
4. Point `storeFile` to the privately stored original keystore and fill its passwords from the original private information file.
5. Never commit the real properties, keystore, passwords, API secrets, session tokens, or service-role credentials.

The tracked `.env` contains publishable client configuration only. No private API key is required for the current APK.

## Signed update

1. Publish website-only changes first. They do not need a new APK.
2. For native changes, increase `versionCode` and update `versionName` in `android/app/build.gradle`.
3. Run `bun run android:sync` from the repository root.
4. Build from `android/` with `./gradlew clean assembleRelease`, or `gradlew.bat clean assembleRelease` on Windows.
5. Find the release at `android/app/build/outputs/apk/release/app-release.apk`.
6. Verify it with `apksigner verify --verbose --print-certs` and compare its SHA-256 signer with the original APK.
7. Test installation over the old app, offline reconnect, playback, background controls, authentication, and long-play behavior on a real phone.

The APK opens the published Cadence site and contains a local reconnect page for failed connections. Saved songs are bookmarks; audio downloads remain a future feature.
