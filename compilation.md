# Cadence — Real Version 1 Compilation Plan

This document is the build and release baseline from 20 Sep 2026 onward.

## What "Version 1" means now

The current working app is the **pre-V1 foundation**. It proves the catalogue, player,
sound modes, search, Shorts, library, settings, Android shell, and performance approach.
It is not the release we will call Version 1.

**Real Version 1** will be compiled for testing after the four feature sets below are
complete. We will not repeatedly compile partial APKs between sets unless a native-only
problem makes that necessary.

## Permanent Android identity and signing key

- Package ID: `app.lovable.melodyflow_harmony_hub.twa`
- Permanent key alias: `my-key-alias`
- Permanent signing file: `signing.keystore` from the **first PWABuilder Google Play
  package** supplied by the owner.
- That original uploaded ZIP was verified to contain `signing.keystore`,
  `signing-key-info.txt`, and `assetlinks.json`.
- The uploaded copy is not a safe permanent backup and is not stored in the app or its
  database. The owner must retain the original ZIP and passwords in at least two private
  locations.
- The private keystore and passwords must never be committed to the repository or put in
  Lovable Cloud.
- Every future Android release uses the same package ID and this same key, with a higher
  `versionCode`. That is what makes Android install it as an update to the same app.
- Never generate a replacement key and never start another PWABuilder project.

Before compiling the real V1, copy the original keystore to a private computer location,
create `android/keystore.properties` from the supplied example, and point `storeFile` to
that private file. Full release steps remain in `ANDROID_RELEASE.md`.

## Four feature sets

### Set 1 — Identity, authentication, onboarding, profile foundation

- Email and Google sign-in through Lovable Cloud.
- Account-bound onboarding: artist image grid, genres, then languages.
- One-time migration of the existing device library and listening history after sign-in.
- Atomic, case-insensitive username claim with live availability, reserved names, and
  strict 3–20 character rules.
- Editable display name, avatar, custom status, and initial badge presentation.
- Full profile page plus a compact profile view used inside rooms, bud lists, and shared
  song surfaces.

### Set 2 — Presence, listening identity, song of the day, stats

- Realtime online, idle, offline, and listening states.
- Idle after five minutes without interaction; offline when heartbeat stops; last-seen
  text for offline buds.
- Live now-playing card with artwork, title, artist, and elapsed progress.
- Song of the day is the first eligible track played each local day and rolls over at
  local midnight.
- Continuously updated profile stats: minutes listened, top songs, top artists, streaks,
  score, and earned badge tiers.
- Realtime channels, not polling, with a strict battery budget.

### Set 3 — Buds, song sharing, approvals, score

- Find and add people by username; mutual acceptance creates a bud relationship.
- Incoming, outgoing, accepted, blocked, and removed relationship states.
- Compact profile preview from lists and rooms; explicit action opens the full profile.
- Song-only message feed: normal shares and approval requests, no free-text DMs.
- Approval cards include artwork, inline play, accept, deny, and an authoritative
  three-day expiry. Expired cards become inactive and cannot be decided afterward.
- Cadence score can grow into the billions through validated server events, not client
  edits. Sharing earns points; approvals earn more; bud streaks multiply rewards.
- Taste score begins at 100%, changes slowly across many verdicts, and limits the effect
  of any single bud.

### Set 4 — Music rooms

- A bud creates a private room and invites currently online buds.
- A 15-second in-app invite bar offers accept or decline; expiry removes the invite.
- Gorgeous full-screen room with host first, attendees, current artwork, restrained
  playing motion, queue context, and a clear exit.
- Host controls playback and can grant or revoke control for selected attendees.
- Room playback state is synchronized for listeners; resync handles late joins and
  temporary connection loss.
- Group text chat exists only inside rooms.
- Background/killed-app invitations and reliable minimized playback are native Android
  follow-ups and require a signed APK rebuild.

## Profile design decision before implementation

Five concept boards are produced before Set 1 begins. Each direction must show:

1. A compact profile preview.
2. A dedicated full profile.
3. A connected social surface such as a song approval feed or music room.

The chosen direction becomes the profile design law. Later customization may add profile
animations and collectible treatments, but those are deliberately excluded from V1 until
the static hierarchy and performance are proven.

## Data and security rules

- Persistent accounts, profiles, relationships, messages, scores, rooms, and presence
  use Lovable Cloud.
- Roles, if introduced, live in a separate role table and are verified on the server.
- Every user-facing table has row-level access rules and explicit grants.
- Username claims, approval decisions, score changes, and room privileges are enforced
  server-side and cannot be trusted from the phone alone.
- Bud-only profile fields remain inaccessible to strangers.

## What updates require another APK

Most Set 1–4 work is delivered by publishing the app and does not require an Android
rebuild: screens, profile logic, accounts, presence, buds, shares, rooms, and room chat.

A higher signed Android build is required for launcher/splash changes, permissions,
background push notifications, lock-screen/native player changes, home-screen widgets,
offline download storage, and other Android service work.

## Native work after the real V1 feature baseline

After Sets 1–4 are complete, the Android track continues with:

1. Compile and sign one complete V1 test APK with the original key.
2. Verify online launch, first-ever offline launch, reconnect behavior, URL-free shell,
   Shorts, room playback, notification controls, and long-play heat on a real phone.
3. Add true offline downloads and saved-media storage.
4. Add background push notifications for bud requests, approvals, and room invites.
5. Finish lock-screen player presentation and Android home/lock-screen widget work.
6. Re-test power, network, memory, and background behavior before each native release.

## Compilation checkpoint

The first APK called **Cadence Version 1** is built only after all four sets pass browser
and phone-sized checks. Android Studio then syncs the permanent `android` project,
increments `versionCode`, signs with the original keystore, and produces one APK for
device testing. Publishing remains owner-approved only.
