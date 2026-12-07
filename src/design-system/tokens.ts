export type ThemeId = 'neutral' | 'aura' | 'noir' | 'forest';
export type AccentId = 'ocean' | 'lavender' | 'sage' | 'peach' | 'silver';

export interface ThemeDefinition {
  id: ThemeId;
  name: string;
  tierLabel: 'Default' | 'Premium';
  isPremium: boolean;
  traits: string;
  thumbnail: string;
  /** Desktop stage backdrop behind the 3 phone frames */
  stageBackground: string;
  /** Left sidebar chrome surfaces */
  sidebarBackground: string;
  sidebarPanelBackground: string;
  sidebarActiveRowBackground: string;
  bottomDockBackground: string;
  /** Phone 1 — Home / Discover */
  homeBackground: string;
  /** Phone 2 — Classic Now Playing */
  playerBackground: string;
  /** Phone 3 — Luminous Lyrics Now Playing */
  lyricPlayerBackground: string;
  lyricAccentText: string;
  lyricPlayButtonBackground: string;
  /** Phone 4 — Artist Profile */
  artistBackground: string;
  /** Frosted mini player surface (shared by Screen 1 & Screen 3) */
  miniPlayerBackground: string;
  miniPlayerBorder: string;
  miniPlayerTextPrimary: string;
  miniPlayerTextSecondary: string;
  miniPlayerIconColor: string;
  /** Frosted bottom tab bar (Screen 1) */
  tabBarBackground: string;
  tabBarBorder: string;
  tabBarActiveColor: string;
  tabBarInactiveColor: string;
  /** Buttons & Controls inside screens */
  inactiveChipBackground: string;
  inactiveChipText: string;
  playButtonBackground: string;
  playButtonIcon: string;
  followButtonBackground: string;
  followButtonText: string;
  scrubberTrackColor: string;
  scrubberFillColor: string;
  sheetBackground: string;
  sheetBorder: string;
}

export interface AccentDefinition {
  id: AccentId;
  name: string;
  swatchHex: string;
  activeChipBackground: string;
  activeChipText: string;
  toggleHex: string;
  highlightHex: string;
  ringHex: string;
}

/**
 * Cadence Design Tokens — Single Source of Truth
 * Extracted directly from the Cadence wireframe specification.
 * Easily transferable into any React / React Native / Tailwind music app.
 */
export const CADENCE_THEMES: Record<ThemeId, ThemeDefinition> = {
  neutral: {
    id: 'neutral',
    name: 'Neutral',
    tierLabel: 'Default',
    isPremium: false,
    traits: 'Clean · Modern · Focused',
    thumbnail: '/assets/cadence/theme-neutral.png',
    stageBackground: 'linear-gradient(155deg, #46556C 0%, #2C374B 52%, #1A2330 100%)',
    sidebarBackground: '#1B2331',
    sidebarPanelBackground: '#1F2737',
    sidebarActiveRowBackground: '#273144',
    bottomDockBackground: 'rgba(29, 37, 52, 0.92)',
    homeBackground: 'linear-gradient(180deg, #3E4B62 0%, #323D52 36%, #415067 74%, #9AA8BE 100%)',
    playerBackground: 'linear-gradient(180deg, #202938 0%, #1B2331 50%, #16202F 100%)',
    lyricPlayerBackground:
      'linear-gradient(148deg, #8395D2 0%, #A9A6DC 36%, #E3C3C9 66%, #948EC8 100%)',
    lyricAccentText: '#FCE0D4',
    lyricPlayButtonBackground:
      'linear-gradient(135deg, rgba(196, 204, 248, 0.72) 0%, rgba(246, 214, 224, 0.84) 100%)',
    artistBackground: 'linear-gradient(180deg, #58647D 0%, #3E4A62 34%, #38465C 76%, #314055 100%)',
    miniPlayerBackground: 'rgba(195, 202, 219, 0.92)',
    miniPlayerBorder: 'rgba(255, 255, 255, 0.35)',
    miniPlayerTextPrimary: '#16202F',
    miniPlayerTextSecondary: '#415067',
    miniPlayerIconColor: '#16202F',
    tabBarBackground: 'rgba(174, 184, 202, 0.92)',
    tabBarBorder: 'rgba(255, 255, 255, 0.25)',
    tabBarActiveColor: '#1C314D',
    tabBarInactiveColor: '#3C4B63',
    inactiveChipBackground: 'rgba(255, 255, 255, 0.12)',
    inactiveChipText: '#E8EEF7',
    playButtonBackground: '#E4EDF6',
    playButtonIcon: '#16202F',
    followButtonBackground: '#C9D2E4',
    followButtonText: '#1A2334',
    scrubberTrackColor: 'rgba(255, 255, 255, 0.22)',
    scrubberFillColor: '#DCE5F2',
    sheetBackground: 'rgba(24, 32, 46, 0.96)',
    sheetBorder: 'rgba(255, 255, 255, 0.12)',
  },
  aura: {
    id: 'aura',
    name: 'Aura',
    tierLabel: 'Premium',
    isPremium: true,
    traits: 'Soft · Dreamy · Calm',
    thumbnail: '/assets/cadence/theme-aura.png',
    stageBackground: 'linear-gradient(155deg, #584B78 0%, #332A4E 52%, #1D1730 100%)',
    sidebarBackground: '#1C182C',
    sidebarPanelBackground: '#231E36',
    sidebarActiveRowBackground: '#30294A',
    bottomDockBackground: 'rgba(32, 27, 50, 0.92)',
    homeBackground: 'linear-gradient(180deg, #574879 0%, #413460 36%, #5F4C7E 74%, #BCA7D2 100%)',
    playerBackground: 'linear-gradient(180deg, #2D2343 0%, #231B36 50%, #19132A 100%)',
    lyricPlayerBackground:
      'linear-gradient(148deg, #7463A8 0%, #A285CA 38%, #DFB5CE 68%, #6D5A9E 100%)',
    lyricAccentText: '#FDE1EF',
    lyricPlayButtonBackground:
      'linear-gradient(135deg, rgba(206, 184, 244, 0.74) 0%, rgba(244, 206, 230, 0.84) 100%)',
    artistBackground: 'linear-gradient(180deg, #6E5D92 0%, #4B3D6B 34%, #3E325B 76%, #31274A 100%)',
    miniPlayerBackground: 'rgba(227, 214, 241, 0.92)',
    miniPlayerBorder: 'rgba(255, 255, 255, 0.38)',
    miniPlayerTextPrimary: '#221737',
    miniPlayerTextSecondary: '#544572',
    miniPlayerIconColor: '#221737',
    tabBarBackground: 'rgba(208, 193, 226, 0.92)',
    tabBarBorder: 'rgba(255, 255, 255, 0.28)',
    tabBarActiveColor: '#2B1D4A',
    tabBarInactiveColor: '#564775',
    inactiveChipBackground: 'rgba(255, 255, 255, 0.13)',
    inactiveChipText: '#F1ECFA',
    playButtonBackground: '#EFE8FA',
    playButtonIcon: '#211635',
    followButtonBackground: '#DDD4EE',
    followButtonText: '#23183A',
    scrubberTrackColor: 'rgba(255, 255, 255, 0.24)',
    scrubberFillColor: '#E5D9F8',
    sheetBackground: 'rgba(32, 24, 49, 0.96)',
    sheetBorder: 'rgba(255, 255, 255, 0.14)',
  },
  noir: {
    id: 'noir',
    name: 'Noir',
    tierLabel: 'Premium',
    isPremium: true,
    traits: 'Dark · Minimal · Immersive',
    thumbnail: '/assets/cadence/theme-noir.png',
    stageBackground: 'linear-gradient(155deg, #272B35 0%, #151820 52%, #0C0E13 100%)',
    sidebarBackground: '#12151C',
    sidebarPanelBackground: '#171A23',
    sidebarActiveRowBackground: '#222734',
    bottomDockBackground: 'rgba(20, 23, 31, 0.94)',
    homeBackground: 'linear-gradient(180deg, #1E222A 0%, #14171D 40%, #161A21 76%, #202530 100%)',
    playerBackground: 'linear-gradient(180deg, #15181F 0%, #101218 50%, #0B0D11 100%)',
    lyricPlayerBackground:
      'linear-gradient(148deg, #2A3040 0%, #1E222E 42%, #312A3D 72%, #141720 100%)',
    lyricAccentText: '#D6E0FA',
    lyricPlayButtonBackground:
      'linear-gradient(135deg, rgba(255, 255, 255, 0.24) 0%, rgba(196, 208, 236, 0.34) 100%)',
    artistBackground: 'linear-gradient(180deg, #2A2F3A 0%, #1A1E26 36%, #14171E 76%, #0F1218 100%)',
    miniPlayerBackground: 'rgba(36, 41, 52, 0.94)',
    miniPlayerBorder: 'rgba(255, 255, 255, 0.12)',
    miniPlayerTextPrimary: '#F1F5F9',
    miniPlayerTextSecondary: '#9CA7B8',
    miniPlayerIconColor: '#F1F5F9',
    tabBarBackground: 'rgba(22, 25, 33, 0.96)',
    tabBarBorder: 'rgba(255, 255, 255, 0.08)',
    tabBarActiveColor: '#FFFFFF',
    tabBarInactiveColor: '#7D8799',
    inactiveChipBackground: 'rgba(255, 255, 255, 0.09)',
    inactiveChipText: '#E2E8F0',
    playButtonBackground: '#F1F5F9',
    playButtonIcon: '#0F1218',
    followButtonBackground: '#E2E8F0',
    followButtonText: '#11141B',
    scrubberTrackColor: 'rgba(255, 255, 255, 0.18)',
    scrubberFillColor: '#F1F5F9',
    sheetBackground: 'rgba(18, 21, 28, 0.97)',
    sheetBorder: 'rgba(255, 255, 255, 0.1)',
  },
  forest: {
    id: 'forest',
    name: 'Forest',
    tierLabel: 'Premium',
    isPremium: true,
    traits: 'Natural · Calm · Balanced',
    thumbnail: '/assets/cadence/theme-forest.png',
    stageBackground: 'linear-gradient(155deg, #3C5147 0%, #24342D 52%, #16221D 100%)',
    sidebarBackground: '#17221E',
    sidebarPanelBackground: '#1D2B26',
    sidebarActiveRowBackground: '#263831',
    bottomDockBackground: 'rgba(25, 37, 32, 0.92)',
    homeBackground: 'linear-gradient(180deg, #394E44 0%, #2B3C34 38%, #3B5247 74%, #9CB4A5 100%)',
    playerBackground: 'linear-gradient(180deg, #1E2E27 0%, #17241E 50%, #111C17 100%)',
    lyricPlayerBackground:
      'linear-gradient(148deg, #4B6A5E 0%, #6D8B7E 40%, #C2C9B2 70%, #3E584E 100%)',
    lyricAccentText: '#EFF7DC',
    lyricPlayButtonBackground:
      'linear-gradient(135deg, rgba(208, 232, 218, 0.56) 0%, rgba(238, 240, 212, 0.72) 100%)',
    artistBackground: 'linear-gradient(180deg, #4B6357 0%, #34473E 36%, #2C3D35 76%, #23322B 100%)',
    miniPlayerBackground: 'rgba(205, 219, 210, 0.92)',
    miniPlayerBorder: 'rgba(255, 255, 255, 0.34)',
    miniPlayerTextPrimary: '#17251F',
    miniPlayerTextSecondary: '#3E5449',
    miniPlayerIconColor: '#17251F',
    tabBarBackground: 'rgba(183, 200, 189, 0.92)',
    tabBarBorder: 'rgba(255, 255, 255, 0.25)',
    tabBarActiveColor: '#173026',
    tabBarInactiveColor: '#3E554B',
    inactiveChipBackground: 'rgba(255, 255, 255, 0.12)',
    inactiveChipText: '#E9F2EC',
    playButtonBackground: '#E4F0E9',
    playButtonIcon: '#16241E',
    followButtonBackground: '#CEDFD4',
    followButtonText: '#17261F',
    scrubberTrackColor: 'rgba(255, 255, 255, 0.22)',
    scrubberFillColor: '#D5E9DD',
    sheetBackground: 'rgba(21, 33, 28, 0.96)',
    sheetBorder: 'rgba(255, 255, 255, 0.12)',
  },
};

export const THEME_ORDER: ThemeId[] = ['neutral', 'aura', 'noir', 'forest'];

export const CADENCE_ACCENTS: Record<AccentId, AccentDefinition> = {
  ocean: {
    id: 'ocean',
    name: 'Ocean Blue',
    swatchHex: '#4E8EE9',
    activeChipBackground: '#A4B9F5',
    activeChipText: '#182338',
    toggleHex: '#5194EE',
    highlightHex: '#7DA8F7',
    ringHex: 'rgba(81, 148, 238, 0.45)',
  },
  lavender: {
    id: 'lavender',
    name: 'Soft Lavender',
    swatchHex: '#ACA9EA',
    activeChipBackground: '#C4C0F5',
    activeChipText: '#1E1A39',
    toggleHex: '#9C98E8',
    highlightHex: '#BDB9F2',
    ringHex: 'rgba(172, 169, 234, 0.45)',
  },
  sage: {
    id: 'sage',
    name: 'Mist Sage',
    swatchHex: '#9DC1B4',
    activeChipBackground: '#B4D6C9',
    activeChipText: '#162B23',
    toggleHex: '#7DB29F',
    highlightHex: '#A7CCBE',
    ringHex: 'rgba(157, 193, 180, 0.45)',
  },
  peach: {
    id: 'peach',
    name: 'Warm Peach',
    swatchHex: '#ECC8B2',
    activeChipBackground: '#F4D4C1',
    activeChipText: '#311E14',
    toggleHex: '#DFAA8B',
    highlightHex: '#F0CCB7',
    ringHex: 'rgba(236, 200, 178, 0.45)',
  },
  silver: {
    id: 'silver',
    name: 'Cool Silver',
    swatchHex: '#CCD0DE',
    activeChipBackground: '#DCE0EC',
    activeChipText: '#1A202E',
    toggleHex: '#ADB5CA',
    highlightHex: '#D7DCE8',
    ringHex: 'rgba(204, 208, 222, 0.45)',
  },
};

export const ACCENT_ORDER: AccentId[] = ['ocean', 'lavender', 'sage', 'peach', 'silver'];
