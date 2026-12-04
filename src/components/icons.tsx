import type { ColorValue } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

type P = { size?: number; color?: ColorValue; strokeWidth?: number };

function Base({ size = 22, color = '#F2F5F7', strokeWidth = 2, children }: P & { children: React.ReactNode }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </Svg>
  );
}

export const IconToday = (p: P) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="9" />
    <Path d="M8 12l3 3 5-6" />
  </Base>
);
export const IconScan = (p: P) => (
  <Base {...p}>
    <Path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" />
    <Circle cx="12" cy="12" r="4" />
  </Base>
);
export const IconResults = (p: P) => (
  <Base {...p}>
    <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </Base>
);
export const IconProgress = (p: P) => (
  <Base {...p}>
    <Path d="M3 3v18h18" />
    <Path d="M7 15l4-4 3 3 6-6" />
  </Base>
);
export const IconCheck = (p: P) => (
  <Base {...p}>
    <Path d="M5 12l5 5L20 7" />
  </Base>
);
export const IconBack = (p: P) => (
  <Base {...p}>
    <Path d="M15 18l-6-6 6-6" />
  </Base>
);
export const IconClose = (p: P) => (
  <Base {...p}>
    <Path d="M18 6L6 18M6 6l12 12" />
  </Base>
);
export const IconLock = (p: P) => (
  <Base {...p}>
    <Rect x="4" y="11" width="16" height="10" rx="2" />
    <Path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </Base>
);
export const IconFlame = (p: P) => (
  <Base {...p}>
    <Path d="M12 22c4 0 7-2.7 7-7 0-3-1.6-5.4-3.5-7.5-.5 1.8-1.5 3-3 3.5.4-3-1-6-3.5-8C9 6 5 9 5 15c0 4.3 3 7 7 7z" />
  </Base>
);
export const IconShare = (p: P) => (
  <Base {...p}>
    <Path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
  </Base>
);
export const IconGallery = (p: P) => (
  <Base {...p}>
    <Rect x="3" y="3" width="18" height="18" rx="3" />
    <Circle cx="9" cy="9" r="2" />
    <Path d="M21 15l-5-5L5 21" />
  </Base>
);
export const IconFlip = (p: P) => (
  <Base {...p}>
    <Path d="M20 7h-3l-2-3H9L7 7H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V8a1 1 0 0 0-1-1z" />
    <Path d="M9 13a3 3 0 0 1 5-2.2M15 13a3 3 0 0 1-5 2.2" />
  </Base>
);
export const IconPerson = (p: P) => (
  <Base {...p}>
    <Circle cx="12" cy="8" r="4" />
    <Path d="M5 21c0-4 3.1-6.5 7-6.5s7 2.5 7 6.5" />
  </Base>
);
export const IconPlus = (p: P) => (
  <Base {...p}>
    <Path d="M12 5v14M5 12h14" />
  </Base>
);
export const IconChat = (p: P) => (
  <Base {...p}>
    <Path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
    <Path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01" />
  </Base>
);
export const IconBook = (p: P) => (
  <Base {...p}>
    <Path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z" />
    <Path d="M4 19a2 2 0 0 1 2-2h13M9 7h6" />
  </Base>
);
export const IconDrop = (p: P) => (
  <Base {...p}>
    <Path d="M12 3s6 6.3 6 11a6 6 0 0 1-12 0c0-4.7 6-11 6-11z" />
  </Base>
);
export const IconMoon = (p: P) => (
  <Base {...p}>
    <Path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
  </Base>
);
export const IconBell = (p: P) => (
  <Base {...p}>
    <Path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z" />
    <Path d="M10 20a2 2 0 0 0 4 0" />
  </Base>
);
export const IconStar = (p: P) => (
  <Base {...p}>
    <Path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8L12 3z" />
  </Base>
);
export const IconSend = (p: P) => (
  <Base {...p}>
    <Path d="M4 12l16-8-6 16-2.5-6.5L4 12z" />
  </Base>
);
export const IconChevron = (p: P) => (
  <Base {...p}>
    <Path d="M9 5l7 7-7 7" />
  </Base>
);
export const IconSparkle = (p: P) => (
  <Base {...p}>
    <Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z" />
  </Base>
);
export const IconMinus = (p: P) => (
  <Base {...p}>
    <Path d="M5 12h14" />
  </Base>
);
export const IconSettings = (p: P) => (
  <Base {...p}>
    <Circle cx="12" cy="12" r="3" />
    <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Base>
);
export const IconTrash = (p: P) => (
  <Base {...p}>
    <Path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
  </Base>
);
export const IconMail = (p: P) => (
  <Base {...p}>
    <Rect x="3" y="5" width="18" height="14" rx="2" />
    <Path d="M3 7l9 6 9-6" />
  </Base>
);
