# Cadence social foundation

## Goal
Build the real Version 1 social foundation on Lovable Cloud without disturbing the working catalogue, player, Shorts, library, or Android shell. This release includes accounts, claimed usernames, compact and full profiles, presence, listening identity, buds, song sharing, timed approvals, score, and taste score. Music rooms remain the next update.

## What will be built

### 1. Accounts and onboarding
- Add email/password and managed Google sign-in, confirmation and password-reset states, protected account pages, and reliable sign-out.
- Replace device-only onboarding after sign-in with artist images, genres, and languages; migrate the existing saved library and history once.
- Create two confirmed test accounts with private temporary credentials for two-browser testing.

### 2. Username and profile identity
- Add an atomic, case-insensitive username claim: 3–20 lowercase letters, numbers, dots, or underscores; reserved names blocked; live availability feedback.
- Build avatar upload, display name, custom status, compact profile sheet, and dedicated profile page.
- Use the approved “Legacy Room” direction: music-first identity, relationship proof, brass/charcoal hierarchy, minimal status marks, no follower counts.

### 3. Presence and listening profile
- Add online, idle, and offline states with last-seen time. Idle begins after five minutes; offline is derived when heartbeats stop.
- Publish current track, playback state, and start position efficiently so buds see now-playing without one-second database writes.
- Record the first eligible track of each local day as Song of the Day.
- Add listening minutes, top songs/artists, streaks, score, taste score, and earned badge presentation.

### 4. Buds and song-only inbox
- Add username search, incoming/outgoing requests, accept, remove, and block states.
- Build the Buds page and compact profile preview with mutual context and live status.
- Add a song-only inbox for normal shares and approval requests. Approval cards have inline play, accept/deny, and authoritative three-day expiry; there is no free-text DM composer.
- Calculate score and taste changes on trusted server/database paths so a phone cannot edit its own score.

### 5. Placement in Cadence
- Replace the Settings tab with a Profile tab; sound and preference settings remain reachable from the profile header.
- Add Buds and Inbox entry points inside Profile while keeping the five-item bottom navigation stable.
- Add Share actions to track rows and now-playing surfaces, opening a bud picker rather than crowding the player.
- Keep rooms visibly out of this build; no dead room controls or placeholder promises.

## Technical details
- Add separate Cloud tables for profiles, presence, friendships, listening activity, daily songs, stats, song shares, and approval decisions, with explicit grants, row-level rules, indexes, timestamps, and realtime only where needed.
- Keep role data separate if roles are later introduced; no client-side privilege checks.
- Use authenticated server functions for claims, relationship mutations, approvals, and score effects; use browser realtime subscriptions with cleanup for permitted live reads.
- Use a private avatar storage bucket with owner-scoped upload rules and signed display URLs.
- Derive expiry and offline status from timestamps instead of scheduled polling jobs.
- Preserve the existing battery law: heartbeat/activity writes are throttled, playback progress is represented by timestamps, and no global one-second rerenders are added.

## Verification
- Verify signup, confirmation messaging, login, Google entry, reset password, username collisions, reserved names, avatar upload, and sign-out.
- Use the two test accounts in separate browser contexts to verify requests, acceptance, live online/idle/offline/last-seen, now-playing, song sharing, approval expiry/decision, score, and taste updates.
- Verify profile, buds, and inbox at phone and desktop sizes; confirm existing playback, search, Shorts, library, settings, offline shell, and Android bridge still load.
- Run database security checks and confirm users cannot edit another profile, forge friendships, decide another user’s approval, or modify scores directly.

## Delivery boundary
The social feature set updates through publishing and does not require a new APK. Native room behavior, push notifications, lock-screen refinements, widgets, and offline downloads remain the next native phase. The first APK called Version 1 will still use the original signing key after the agreed feature baseline is complete.
