# Cadence — Real Version 1 Feature Specification

This is the agreed baseline for the real Version 1. The current player/catalogue app is
the pre-V1 foundation. `CONTEXT.md` stays the design and pipeline law;
`compilation.md` defines the four-set build and release sequence. Nothing below is
complete yet.

---

## A. Accounts and onboarding

- Real accounts on Lovable Cloud (email plus Google sign-in), replacing the
  device-only profile. Existing on-device library and history migrate up on first
  sign-in.
- Onboarding becomes account-bound, so taste follows the person, not the phone.
- Richer onboarding: pick artists from a visual grid of artist images, then genres,
  then languages. Each step feeds the recommendation profile.
- **Username claim**, unique platform-wide (Instagram/Twitter rules): 3-20
  characters, lowercase letters, numbers, underscore and dot; case-insensitive
  uniqueness; reserved-word blocklist; taken names rejected live while typing;
  claimed atomically at the database level so two simultaneous signups can never win
  the same name. Display name is separate and freely editable.

## B. Profile (Discord-shaped)

- Full-page profile card: avatar, display name, username, custom status text, badges.
- **Presence**: online, idle, offline, listening. Derived from a heartbeat, not
  guessed — idle after 5 minutes without interaction, offline after the heartbeat
  stops, and offline profiles show "last seen 12 minutes ago".
- **Now streaming**: the track being played appears live on the profile with artwork,
  title, artist and elapsed time, the way Discord shows Spotify. Live-synced to
  anyone viewing the profile.
- **Song of the day**: the first track played each day is pinned to the profile as a
  bar with artwork and title, and rolls over at local midnight.
- **Stats**: an always-on, Spotify-Wrapped-style section — top songs, top artists,
  minutes listened, streaks — personal to that user, refreshed continuously rather
  than once a year.
- Visibility: friends-only in the first release; public/private toggle later.

## C. Buds (friends)

- Add by username, mutual accept required. Accepted pairs are "buds".
- Buds see each other's profile, presence and now-streaming.
- Bud list screen with pending in/out requests, and remove/block.

## D. Sharing, approvals and scores

- **Share a song to a bud** — plain share, no approval needed.
- **Approval request** — send a song for a verdict. In the bud's message feed it
  appears as an embedded card: artwork, title, artist, an inline play button, and
  accept/deny beside it. A **3-day timer** runs on the card; on expiry it greys out,
  becomes unplayable and reads "Expired".
- The message feed carries only shared songs and approval cards — no free-text
  messages in DMs.
- **Score** (Snapchat-score energy, can reach billions): sharing adds points,
  approvals add noticeably more, and streaks with each bud multiply. Badge tiers at
  milestones.
- **Taste score**: starts at 100%, moves on accumulated approvals and denials across
  all buds. Deliberately slow-moving — never a drastic drop from one denial, and
  weighted so a single bud cannot tank it.

## E. Music rooms

- A bud hosts a private room and invites buds who are online.
- The invite arrives as a **15-second flash bar at the top of the invitee's screen**
  with accept/decline, then vanishes. Decline sends "request declined" back to the
  host; accept transitions straight into the room.
- Full-screen room UI: host avatar first, then attendee avatars, artwork, and a
  playing animation.
- The host controls playback; everyone else hears exactly what the host plays,
  in sync, and cannot control it. Playback continues when the app is minimised.
- The host can grant playback privileges to specific attendees.
- The room has group chat (unlike DMs, text is allowed here).
- Clear exit back to home.

## F. Player and catalogue

- **Lyrics**: a transparent lyrics tab over the now-playing screen, time-synced where
  synced lyrics exist and plain-text otherwise.
- **Wider catalogue**: fix the western-originals gap (see `feedback.md` item 1) —
  build a server-side editorial index from charts, albums and artist pages, then a
  licensed provider at v10.
- Higher quality tiers with a picker, and a data-saver mode.
- Playlists, album and artist pages, sleep timer, crossfade, gapless queue.

## G. Platform quality

- Security: row-level access on every table, so a user can only ever read their own
  rows plus what their buds are allowed to expose.
- Presence, rooms and now-streaming run on realtime channels, not polling.
- Performance budget: no regressions to startup or battery. Web Audio stays off
  unless a sound effect is actually engaged.

---

## Real Version 1 build order

1. **Set 1:** accounts, username claim, account-bound onboarding, compact profile, and
   full profile page.
2. **Set 2:** presence, now-streaming sync, song of the day, stats, and badge display.
3. **Set 3:** buds, song-only sharing, approval cards, score, and taste score.
4. **Set 4:** rooms, 15-second invites, synchronized playback privileges, and room chat.

Lyrics and catalogue widening are independent tracks and do not interrupt the four-set
social dependency chain. Native offline downloads, push notifications, lock-screen
presentation, and widgets follow the feature baseline as defined in `compilation.md`.
