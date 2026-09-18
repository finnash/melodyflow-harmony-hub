# Cadence Android release workflow

Cadence now has one permanent Android project. PWABuilder is no longer part of the release process.

## Permanent identity

- Package ID: `app.lovable.melodyflow_harmony_hub.twa`
- Original key alias: `my-key-alias`
- The original `signing.keystore` from the first PWABuilder ZIP is the permanent signing identity.
- The key and its passwords must never be committed, emailed publicly, or regenerated.
- Losing the key means Android will reject future releases as updates and a new store listing will be required.

Back up the original PWABuilder ZIP in at least two private locations. Do not rename or modify the keystore inside it.

## One-time computer setup

1. Install Android Studio and open the `android` folder.
2. Copy `android/keystore.properties.example` to `android/keystore.properties`.
3. Set `storeFile` to the absolute path of the original `signing.keystore`.
4. Fill `storePassword` and `keyPassword` from the private `signing-key-info.txt` in the original ZIP.
5. Keep `keyAlias=my-key-alias`.

The real `keystore.properties`, `.keystore`, and `.jks` files are ignored by the Android project and must remain private.

## Build an update

1. Change the app normally in Lovable.
2. For web-only screen or catalogue changes, publish. No Android rebuild is needed.
3. For native changes, run `bun run android:sync`, then open Android Studio with `bun run android:open`.
4. Increase `versionCode` in `android/app/build.gradle` for every Android release. Never reuse a published version code.
5. Build a signed Android App Bundle for Play Store release or a signed APK for direct testing.
6. Verify the release certificate before distributing it:

   ```text
   apksigner verify --print-certs cadence-release.apk
   ```

   Its SHA-256 must match the certificate recorded in the original package and the published Digital Asset Links file.

## What updates without rebuilding

Published screens, search, catalogue behavior, accounts, profiles, recommendations, and most player controls load from the Cadence site and update when the app is reopened online.

## What requires a new signed Android release

Launcher icon, native splash behavior, permissions, offline engine changes, downloads, notification/media-service changes, and other Android capabilities require a higher version code and a release signed with the same original key.

## Offline behavior

- The APK contains a local Cadence reconnect screen, so a first-ever offline launch cannot expose a Chrome error page.
- Previously visited screens are cached after an online visit and can open offline.
- Reconnection restores the live app.
- Saved songs are bookmarks until the separate download feature is implemented; audio is not claimed to work offline yet.