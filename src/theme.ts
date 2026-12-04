// Glowr tasarım sistemi — prototipteki "Neon Mint" paleti.
export const colors = {
  bg: '#0B0D10',
  card: '#16191F',
  cardBorder: '#262B33',
  track: '#2A3038',
  tabBar: '#0E1014',
  divider: '#1E232A',
  primary: '#2EF2A6', // neon nane
  accent: '#7CF5FF', // buz mavisi
  flame: '#FFB547',
  text: '#F2F5F7',
  textSoft: '#D5DAE0',
  muted: '#9AA3AD',
  faint: '#8A939E',
  danger: '#FF6B6B',
  onPrimary: '#0B0D10',
} as const;

export const fonts = {
  display: 'SpaceGrotesk_700Bold',
  displayMedium: 'SpaceGrotesk_600SemiBold',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemi: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

export const radius = { sm: 10, md: 14, lg: 18, xl: 24, pill: 999 } as const;
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 } as const;
