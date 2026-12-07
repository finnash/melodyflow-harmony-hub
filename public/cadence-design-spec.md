# Cadence — Production UI Design Specification & Architecture Handoff (v2.0)

> Complete engineering, design token, Android responsive scaling, and dual music-player handoff for rebuilding Cadence in Antigravity or integrating into an existing music application.

---

## 1. Required Libraries & Cross-Stack Equivalents

| Capability | Web / React Stack (`package.json`) | React Native / Expo Equivalent | Android Jetpack Compose Equivalent |
| --- | --- | --- | --- |
| UI Runtime | `react@^19.0.1`, `react-dom@^19.0.1` | `react-native` | Jetpack Compose BOM |
| Motion & Transitions | `motion@^12.23.24` (`motion/react`) | `react-native-reanimated` | `AnimatedContent` / `animateFloatAsState` |
| Iconography | `lucide-react@^0.546.0` | `lucide-react-native` | Lucide Vector Drawables / Material Symbols |
| Utility Styling | `tailwindcss@^4.3.3`, `@tailwindcss/vite@^4.3.3` | `nativewind` / `StyleSheet` | `Modifier` + Material 3 Theme |
| Gradients & Glass | CSS `linear-gradient` + `backdrop-filter: blur(12px)` | `expo-linear-gradient` + `expo-blur` | `Brush.linearGradient` + `Modifier.blur` |
| Fonts | `Plus Jakarta Sans` (display) + `DM Sans` (body) | `expo-font` | Google Fonts / `FontFamily` |

---

## 2. Dynamic Android Studio Emulator & Multi-Screen Scaling

Use `src/design-system/responsive.ts` (`computeResponsiveLayout` + `useCadenceViewport`) and `src/cadence/CadenceMobileApp.tsx` to eliminate screen-size and DPI conflicts on Android Studio emulators:

- **Viewport Safety**: Root `.cadence-mobile-shell` uses `100dvh` and `env(safe-area-inset-top/bottom/left/right)`.
- **Automatic Tiering**:
  - `compact` (`w < 360` or `h < 660`): `padX = 12px`, `touchTarget >= 44px`, bounded artwork `152–210px`.
  - `standard` (`360–411px`): `padX = 14px`, `touchTarget = 48px`.
  - `large` (`412–599px`, Pixel Pro): `padX = 18px`, `touchTarget = 48px`.
  - `tablet` (`>= 600px`): `padX = 24px`, centered max-width column (`540px`).
- **Height + Width Artwork Bounding**: Both `Classic` (`artworkSizePx`) and `Luminous Lyrics` (`lyricArtworkSizePx`) artwork sizes scale from both viewport width and height so the scrubber and transport row never clip off-screen on shorter emulators.

---

## 3. Theme System Tokens (4 Themes + 5 Accents + Dynamic Theme)

All themes live in `src/design-system/tokens.ts` and `public/cadence-design-tokens.json`:

1. **Neutral (Default)** — `Clean · Modern · Focused`
   - Home: `linear-gradient(180deg, #3E4B62 0%, #323D52 36%, #415067 74%, #9AA8BE 100%)`
   - Classic Player: `linear-gradient(180deg, #202938 0%, #1B2331 50%, #16202F 100%)`
   - Luminous Lyric Player: `linear-gradient(148deg, #8395D2 0%, #A9A6DC 36%, #E3C3C9 66%, #948EC8 100%)`, accent lyric `#FCE0D4`
   - Artist: `linear-gradient(180deg, #58647D 0%, #3E4A62 34%, #38465C 76%, #314055 100%)`
2. **Aura (Premium)** — `Soft · Dreamy · Calm` (lavender-plum gradients, lyric accent `#FDE1EF`)
3. **Noir (Premium)** — `Dark · Minimal · Immersive` (obsidian slate gradients, lyric accent `#D6E0FA`)
4. **Forest (Premium)** — `Natural · Calm · Balanced` (eucalyptus pine gradients, lyric accent `#EFF7DC`)
5. **5 Accent Swatches**: Ocean (`#4E8EE9`), Lavender (`#ACA9EA`), Sage (`#9DC1B4`), Peach (`#ECC8B2`), Silver (`#CCD0DE`).
6. **Dynamic Theme**: Soft radial ambient glow tint extracted from `track.artworkTintHex` via `resolveCadenceTheme()`.

---

## 4. Dual Synchronized Music Players

### A. Classic Now Playing (`src/screens/NowPlayingScreen.tsx`)
- Dark atmospheric surface, context header (`PLAYING FROM ALBUM`), rounded square cover (`20px` radius) that subtly scales (`1.0` playing / `0.94` paused), track title + artist + favorite heart, accent scrubber with tabular timestamps, solid high-contrast circular Play/Pause (`56px`), and bottom Device / Queue / Options sheets.

### B. Luminous Lyrics Player (`src/screens/LyricPlayerScreen.tsx`)
- Dreamy pastel gradient canvas (`lyricPlayerBackground`) with soft radial top-right blush and bottom-left iris glows.
- Minimal header (`ChevronDown` | `Track Title` + `Artist` | `MoreHorizontal`).
- Glass-ringed rounded artwork (`rounded-[20px] ring-1 ring-white/40`).
- Interactive 3-line synchronized lyric window (`motion/react` layout transitions):
  - **Active line**: `Plus Jakarta Sans` `20px Bold`, white text with `accentPhrase` highlighted in `theme.lyricAccentText` (e.g., `"I found you in the "` + `"golden hour"`).
  - **Next line (`+1`)**: `15.5px Medium`, `64%` opacity.
  - **Upcoming line (`+2`)**: `14.5px Medium`, `30%` opacity.
  - Clicking any lyric line jumps playback directly to `line.timeSec` and syncs across all screens.
- Crisp white scrubber + `tabular-nums` timestamps (`1:42` / `3:56`).
- Iridescent translucent glass Play/Pause button (`backdrop-blur-md ring-1 ring-white/60`, `theme.lyricPlayButtonBackground`) flanked by Shuffle, Prev, Next, Repeat, plus Device and Queue bottom sheets.

---

## 5. Additional Production Screens

- **App Launch Splash (`src/screens/SplashScreen.tsx`)**: Pure 13-bar animated waveform `C` monogram + staggered `"Cadence"` wordmark only (no progress bar or secondary tagline).
- **Scrollable Home (`src/screens/HomeScreen.tsx` + `src/components/HomeFeedSections.tsx`)**: Scroll-elevated frosted header, category pills, slow 4.8s animated hero slideshow with peeking side cards, Recently Played, Made For You, Jump Back In, Featured Artists, New Releases, Trending Now, and Curated Moods.
- **Artist (`src/screens/ArtistScreen.tsx`)**: Verified badge, Follow toggle, Top Tracks with active equalizer, Albums carousel, floating MiniPlayer.
- **Profile / Themes / Settings (`ProfileScreen.tsx`, `ThemesScreen.tsx`, `SettingsScreen.tsx`)**: Profile displays top-right Settings gear, 3 power stat tiles, Top Artist spotlight, and Themes entry card; Themes houses all theme/accent/dynamic controls; Settings houses Playback, Audio Quality, and Privacy & Alerts.

---

## 6. Clean Production Barrel Export

Import production code directly from `src/cadence/index.ts` (excludes desktop showcase chrome):
```ts
import {
  CadenceMobileApp,
  HomeScreen,
  NowPlayingScreen,
  LyricPlayerScreen,
  ArtistScreen,
  SplashScreen,
  useCadenceViewport,
  computeResponsiveLayout,
  resolveCadenceTheme,
  cadenceReducer,
} from './cadence';
```
