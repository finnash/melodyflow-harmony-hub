# Cadence Android build and release guide

Last reviewed: 3 December 2026.

This is the canonical handoff for cloning the GitHub repository, compiling Cadence in Android Studio, signing an installable APK, and advancing later versions. `ANDROID_RELEASE.md` is a short companion checklist. Do not use PWABuilder for Cadence.

## 1. What the APK contains

Cadence is a React and TypeScript web app inside a permanent Capacitor Android shell. The Android project is included in the repository under `android/`.

The APK opens the published Cadence website inside the native app shell. It also contains:

- The permanent package ID `app.lovable.melodyflow_harmony_hub.twa`.
- Cadence launcher and splash artwork.
- A local offline reconnect screen, so a failed connection does not expose a Chrome error page.
- Native media-notification and lock-screen control support.
- The current Android release identity: `versionName "2.0.0"`, `versionCode 2`.

Most app screens, accounts, catalogue changes, lyrics, recommendations, and player improvements arrive by publishing the website. They do not require another APK. Android permissions, native services, launcher artwork, offline-shell changes, and Capacitor plugin changes do require another signed APK.

### Verification completed on 3 December 2026

- `assembleRelease` completed successfully with Java 21, SDK 36, and the original private keystore.
- The new APK passes APK Signature Scheme v2 verification, which supports the app's Android 7.0 minimum.
- Its package ID is unchanged and its signer certificate exactly matches the original APK.
- The original APK is `versionCode 1`; the new APK is `versionCode 2`, so Android recognizes it as an update.
- The compiled release size is approximately 4.4 MB.
- Physical-phone installation and background-media testing remain part of the acceptance test below.

## 2. Repository handoff checklist

The repository already tracks the complete Android project, Gradle wrapper, Capacitor configuration, native media service, icons, splash images, and offline fallback. Your friend must clone the whole repository, not only `src/`.

Before sharing the repository:

1. Run `git status --short` and review every changed file.
2. Confirm `android/keystore.properties`, `signing.keystore`, and every `.jks` file are absent from Git. The Android ignore rules already exclude them.
3. Keep the original signing ZIP outside GitHub. Send it separately through a private, encrypted channel only if your friend is authorized to sign updates.
4. Confirm the published site opens at `https://melodyflow-harmony-hub.lovable.app`, because that is the URL compiled into the current native shell.

No private API credential is required to compile this APK.

## 3. Required software

Install these exact requirements:

- Git.
- Node.js 22 LTS or newer.
- Bun, used for the locked JavaScript dependencies and Capacitor commands.
- Android Studio with its built-in JDK 21. Java 21 is required; Java 17 is not sufficient for this Capacitor version.
- Android SDK Platform 36.
- Android SDK Build-Tools 36.0.0.
- Android SDK Platform-Tools, which supplies `adb`.
- An Android phone running Android 7.0 or newer for device testing. The app minimum is API 24.

Android Studio normally supplies the correct SDK and JDK. Do not install a separate system Gradle. The included wrapper uses Gradle 8.14.3 and Android Gradle Plugin 8.13.0.

## 4. Clone and prepare the project

```sh
git clone <repository-url>
cd <repository-folder>
bun install --frozen-lockfile
bun run android:sync
```

Run those commands from the repository root. `android:sync` copies the Capacitor configuration and `native-web/` offline fallback into the Android project.

A separate `bun run build` is not required for this APK configuration. The native shell loads the already published website, while its bundled `webDir` is the small offline fallback. Use `bun run dev` only when developing the website locally.

## 5. Configure Android Studio

1. Open Android Studio.
2. Choose **Open** and select the repository's `android/` folder, not the repository root.
3. Allow Android Studio to install any requested SDK components.
4. Open **Settings > Build, Execution, Deployment > Build Tools > Gradle** and set **Gradle JDK** to the bundled JDK 21.
5. Open **SDK Manager** and confirm Android 36, Build-Tools 36.0.0, and Platform-Tools are installed.
6. Let Gradle Sync finish.

Android Studio creates `android/local.properties` with your computer's SDK path. This file is machine-specific and ignored by Git. Do not copy another person's `local.properties`.

## 6. Environment values and secrets

The tracked `.env` contains only Lovable Cloud publishable client configuration. Publishable values are safe for a client application and are sufficient for this build. Do not replace them with placeholders when compiling the existing published app.

Never add any of these to `.env`, Markdown, GitHub issues, or source code:

- Keystore passwords.
- A private signing keystore.
- A service-role key or database password.
- A private third-party API token.
- Session cookies or user access tokens.

Integration status:

| Item | Needed for this APK? | Where it belongs |
| --- | --- | --- |
| Lovable Cloud publishable URL and key | Yes for the existing web app | Already present in the tracked `.env` |
| Original Android keystore and passwords | Only for a signed update | Private files outside GitHub |
| YouTube Data API credential | No | Optional future server-side integration; not currently configured |
| Discord and PreMiD public IDs | No | Public integration configuration only |
| Service-role key or database password | Never | Do not request or embed it in the app |

## 7. Add the original signing identity privately

To install over an existing Cadence release, the new APK must use the original signing key. A debug key or a newly generated key will be rejected as an update.

1. Obtain the owner's original `Cadence_-_Google_Play_package.zip` privately.
2. Extract `signing.keystore` and `signing-key-info.txt` to a private folder outside the cloned repository.
3. Copy the example file:

   ```sh
   cp android/keystore.properties.example android/keystore.properties
   ```

   On Windows, copy the same two files in Explorer.

4. Edit the ignored `android/keystore.properties` using the private values from `signing-key-info.txt`:

   ```properties
   storeFile=/absolute/private/path/signing.keystore
   storePassword=<private-keystore-password>
   keyAlias=my-key-alias
   keyPassword=<private-key-password>
   ```

5. Use an absolute path to the keystore. On Windows, use forward slashes, for example `C:/Cadence-private/signing.keystore`.
6. Keep `keyAlias=my-key-alias` unless the original private file explicitly records a different alias.

The real `keystore.properties` and keystore must never be committed. The example file intentionally contains no credentials.

## 8. Build the signed release APK

From the repository root:

### macOS or Linux

```sh
cd android
./gradlew clean assembleRelease
```

### Windows

Open a terminal in the repository root:

```bat
cd android
gradlew.bat clean assembleRelease
```

The signed APK is created at:

```text
android/app/build/outputs/apk/release/app-release.apk
```

The release build reads `android/keystore.properties` automatically. If that file is absent, Gradle can produce an unsigned release, which is not suitable for updating a phone. Always verify the signature before sharing the APK.

For a separate debug-only installation, `./gradlew assembleDebug` creates `app-debug.apk`. A debug APK is not a valid update to the original signed app.

## 9. Verify the APK before installation

From the `android/` folder, verify the new release:

```sh
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify --verbose --print-certs app/build/outputs/apk/release/app-release.apk
```

Run the same command against the original `Cadence.apk`. The signer SHA-256 certificate digest must match exactly. A matching package ID and certificate allow Android to recognize the new file as the same app.

Install over the existing app with:

```sh
adb install -r app/build/outputs/apk/release/app-release.apk
```

If Android reports `INSTALL_FAILED_UPDATE_INCOMPATIBLE`, do not generate another key and do not uninstall first. Restore the original signing configuration and rebuild. Uninstalling can erase the app's local data.

## 10. Phone acceptance test

Test the signed release on a real phone before sending it to other people:

1. Install over the old Cadence APK without uninstalling.
2. Open Cadence and confirm there is no browser address bar.
3. Sign in, open Home, search, and play a song.
4. Confirm the Dith cover appears in Search, while no **Community releases** shelf appears on Home.
5. Check play, pause, seek, previous, next, and sound controls.
6. Background the app and test the media notification and lock-screen controls.
7. Enable airplane mode before a fresh launch. The Cadence reconnect screen should appear instead of a browser error.
8. Restore connectivity and confirm **Try again** returns to the live app.
9. Confirm that audio is not expected to play offline.
10. Test a long listening session for heat, battery use, interruptions, and audio recovery.

Browser testing cannot prove Android notification, background playback, signature, or thermal behavior. Those checks require the signed APK on hardware.

## 11. Advancing later versions

Use one release sequence for both web and native work:

- **Web-only update:** publish the website. Keep the Android `versionCode` unchanged. Reopen the app online to receive it.
- **Native patch:** make the native fix, run `bun run android:sync`, increase `versionCode`, update `versionName`, build, and test a signed APK.
- **Native feature release:** combine related native improvements into one tested release instead of repeatedly rebuilding small changes.
- **Major product release:** finish and verify the planned product features first, then produce one signed Android build if those features include native changes.

Current version examples only:

| Release | versionName | versionCode |
| --- | --- | --- |
| Current native baseline | 2.0.0 | 2 |
| Next distributed native build | 2.0.1 or 2.1.0 | 3 |
| Following native build | Choose the appropriate semantic version | 4 |

Always set `versionCode` one integer above the highest code actually distributed. Never reuse a code, decrease it, change the package ID, or replace the signing key.

The current product baseline includes accounts, profiles, presence, buds, song sharing, discovery, Shorts, lyrics, the public download site, and the native media shell. Major deferred work includes music rooms, offline audio downloads, native push notifications, and home-screen widgets. These can be completed and tested as coherent later releases rather than mixed into an unverified APK.

## 12. Troubleshooting

### `SDK location not found`

Open the `android/` folder in Android Studio and allow it to create `local.properties`. For command-line builds, set `ANDROID_HOME` to the SDK installed by Android Studio.

### Unsupported class file or Java version error

Select JDK 21 as the Gradle JDK. Do not use Java 17.

### The app installs as a separate app

Check that `applicationId` is still `app.lovable.melodyflow_harmony_hub.twa`.

### Android rejects the update

Confirm the new `versionCode` is higher and the certificate matches the original APK. Never solve this by creating a new signing key.

### The APK shows an older interface

The shell loads the published website. Publish the web changes, reopen the app online, and check the configured server URL in `capacitor.config.ts`. Rebuilding the APK alone does not publish website changes.

### `google-services.json not found`

The current build logs this as informational because native push notifications are not enabled. It does not block the current release APK. Add the file only when a future push-notification feature is deliberately configured, and keep its setup documented with that release.

## Account and icon update, 12 December 2026

The next release is `versionName "3.1.0"`, `versionCode 4`. Publish the website for the new account screens and playlist rules. Rebuild the signed APK for the new launcher icon, Browser plugin, and verified sign-in return link. Do not decompile an APK.

1. Pull the updated source on your build computer, run `bun install --frozen-lockfile`, then `bun run android:sync`.
2. Publish the website before testing the signed release. Keep the original package and signing key.
3. Build the release in Android Studio and install it over the previous APK.
4. Android verifies `https://melodyflow-harmony-hub.lovable.app/.well-known/assetlinks.json` against the original signing certificate. A debug key will not verify. In Android settings, allow Cadence to open supported links.
5. In the app, choose Google, finish in the secure browser, and tap **Open Cadence**. The app consumes a request-bound return link and opens your profile. Email sign-in stays inside the app.
6. Test sign out, sign back in, and guest likes. Creating a playlist while signed out must open sign-in without creating the playlist. Likes remain on that device.

Google account completion, Android link verification and updating an installed APK require a physical phone. Browser checks cannot prove those steps. If a custom domain is connected later, update the Android host and its asset-links file before the next native release.

The refreshed welcome and profile setup screens use the same current Cadence logo, real catalogue artwork and searchable artist portraits. These screens arrive with the website publish and do not need another APK beyond the version 4 account/icon release.
