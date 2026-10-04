# Animated Cadence launch screen

## Build
- Add a short full-screen launch layer using the existing Cadence logo and warm black/brass visual identity.
- Animate the logo with a restrained record-pulse and ring reveal, then reveal the Cadence name before the screen fades cleanly into the app.
- Keep the animation brief, non-blocking, and shown once per app launch; never show a fake progress bar or delay an already-ready screen.
- Respect reduced-motion settings with a near-instant static logo fade.
- Match the Android native splash background and logo handoff so opening the installed app feels continuous rather than flashing between screens.

## Placement and behavior
- Mount the launch layer at the shared app root so it covers every normal startup path without duplicating page code.
- Keep public song links fast and directly shareable; the animated launch layer will not interrupt `/s/...` public pages.
- Ensure the layer cannot trap taps or remain visible if loading or animation events fail.

## Verification
- Check the launch sequence and final screen at phone and desktop sizes.
- Confirm no blank frame, loading bar, layout shift, blocked controls, runtime errors, or build errors.
- Record the shared startup-layer decision in the project architecture notes and mark the roadmap item complete.
