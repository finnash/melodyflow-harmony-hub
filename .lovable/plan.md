# Cadence native Android foundation

## Goal
Turn Cadence from a Chrome-powered Trusted Web Activity into one permanent Android app project that can be upgraded repeatedly without changing identity. Keep the existing web experience as the shared product UI, but give Android ownership of launch, offline state, playback, and system media controls.

## What will change

### 1. Permanent Android project and signing identity
- Add a Capacitor-based Android project to the repository using the existing package ID: `app.lovable.melodyflow_harmony_hub.twa`.
- Preserve the uploaded signing certificate as the app’s permanent identity, but do not commit the private keystore or password into source control.
- Add a repeatable signed-release workflow that increments version numbers and produces an APK/AAB recognized as an update to the existing install.
- Document exactly where the original keystore is supplied on a computer and which files must be backed up permanently.

### 2. Native launch and offline opening
- Bundle a local Cadence launch/offline screen inside the APK so opening the app never exposes a URL, Chrome error page, share menu, or browser loading bar—even with no connection.
- When online, load the current published Cadence experience; when offline, show the branded home shell with saved/recent items available from device storage and a restrained reconnect status.
- Detect reconnection and transition back to the live catalogue without forcing the user to close the app.
- Keep offline song playback separate: saved songs remain bookmarks until the later download feature is built.

### 3. Native playback ownership
- Establish the Android media-service bridge so Cadence, not Chrome, owns the system media session.
- Route track metadata and play/pause/previous/next actions through the native session, using Cadence artwork and identity in the notification and lock screen.
- Keep the existing web player as the browser fallback while Android uses the native path.
- Preserve Normal/Warm/Wide/8D behavior without running duplicate audio engines.

### 4. Shorts and performance fixes
- Make Shorts settle to one card per gesture and debounce autoplay so fast swipes do not start intermediate tracks.
- Render only the active card and nearby cards, lazy-decode artwork, and remove expensive off-screen blurred layers.
- Stop the Shorts observer from rebuilding every second during playback.
- Close unused audio processing resources when returning to Normal mode and isolate progress updates so the whole feed does not rerender each second.

### 5. Verification
- Verify phone-sized online launch, offline launch, reconnection, Shorts swiping, and playback controls.
- Check that Normal mode avoids the audio-effects processor and that rapid Shorts scrolling does not create repeated audio requests.
- Validate Android package ID, versioning, offline bundled screen, native media service configuration, and signing setup.

## Important delivery boundary
Lovable can build and maintain the Android source project and web app. Producing the final signed APK/AAB requires Android build tools on a computer or a CI build service; PWABuilder will no longer be the release workflow. The first native release can retain the old package ID and signing key so it installs as an update, provided Android accepts the signing lineage and version code.

## Update model after migration
- Most screen, catalogue, search, profile, and account changes: publish the web app; no APK rebuild.
- Native changes such as offline engine, downloads, media service, permissions, launcher icon, or splash: increase the version and release a newly signed APK/AAB from the same Android project.
- Every Android release uses the same package ID and signing key, so there is one continuing Cadence app—not disconnected APKs.
