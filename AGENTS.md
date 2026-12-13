Home header circles use the shared four-friend selector and accessible status popovers, because Home must remain minimal and gestures must preserve navigation.
Home friend activity must derive only from accepted friendships and RLS-protected presence data, because unaccepted users must never expose private listening status.
Catalogue audio stays on the existing source; YouTube videos use a visible official embedded player with exclusive audio handoff, because video access must not become extracted audio or mix simultaneous playback.
Search charts preserve upstream ordering and state platform scope and fetch time; external chart metadata is discovery-only and never supplies audio, while hourly cached refreshes retain dated results on upstream failure.
Lyrics use catalogue text first, then metadata-matched public fallbacks, because availability varies by recording.
User-supplied cover recordings use a curated custom catalogue and recording-specific lyric timestamps before provider lookups, because original-recording lyrics and IDs cannot identify a cover accurately.
The player lyric summary, preview, and full-screen timeline share the existing playback position and one lyric fetch; separate views must never create another audio engine or timer.
Responsive presentation uses one shared wide app frame and the player owns ambient artwork, because route-specific shells drift and duplicate playback state.
Startup branding draws the existing logo with lightweight vector animation in one shared non-blocking launch overlay and bypasses public song links, because shared links must open immediately.
The public download and legal pages use standalone chrome, because acquisition pages must not inherit the signed-in player or app navigation.
Download previews use loaded captures, viewport-paused silent lyric recordings, and explicitly fictional profile fixtures; public marketing must not query private profiles or imply available downloads before release.
Browser MediaSession and native Android media updates run together, because OS controls and bridge apps can depend on either integration path.
PreMiD reads a public DOM playback marker from the shared player, with extension activity sources kept outside the app bundle, because desktop activity must not expose private account data or add another playback engine.
The public version log is sourced from one curated release list and records only major product or interface changes, because minor fixes would make it noisy and untrustworthy.
<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

Playlist creation validates the current account centrally; guest likes stay device-local, so every entry point applies the same account rule.
Android OAuth returns through a verified HTTPS app link bound to a ten-minute native nonce; never use custom-scheme token links or log sign-in URLs.

Welcome and account onboarding share visual selection controls backed by public catalogue portraits and covers; selected artists seed the local feed, avoiding divergent setup experiences.
