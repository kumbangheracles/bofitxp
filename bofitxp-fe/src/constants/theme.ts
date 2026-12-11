/**
 * Warna dan token tema BoFitXP.
 * Prinsip: permukaan netral, warna hanya untuk momen penting
 * (teal = XP/selesai, orange = streak, merah = bahaya, violet = aksi).
 */

import "@/global.css";

import { Platform } from "react-native";

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",

    rajdhani: "rajdhani-",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;

export const palette = {
  // --- Dark surfaces (netral, tanpa tint ungu) ---
  bgDeep: "#0B0B0D",
  bgSurface: "#141417",
  bgElevated: "#1C1C20",
  bgBorder: "#2B2B31",
  bgAlt: "#18181C",

  // --- Primary: Violet (aksi & link saja) ---
  violet: "#6C3FFF",
  violetHover: "#8B5CF6",
  violetLabel: "#A78BFA",
  violetLabelLight: "#5B34D6", // label violet yang terbaca di atas putih
  violetMuted: "#C4B5FD",
  violetSoft: "#E9D5FF",

  // --- Success / XP: Teal ---
  teal: "#00D4AA",
  tealProgress: "#2EEFC7",
  tealDeep: "#008F74", // teks XP di light mode
  tealProgressLight: "#00A383", // bar XP di light mode
  tealSoft: "#DCFCE7",
  tealSoftDark: "#0E2A24",

  // --- Achievement: Gold ---
  gold: "#FFD700",
  goldGlow: "#FFE44D",
  goldDeep: "#A66F00", // emas yang terbaca di light mode
  goldSoft: "#FEF3C7",
  goldSoftDark: "#2A2310",

  // --- Energy / Combo: Orange ---
  orange: "#FF6B35",
  orangeSecondary: "#FF8C5A",
  orangeSoft: "#FFE4E6",

  // --- Alert ---
  danger: "#F43F5E",
  dangerSoft: "#FEE2E2",

  // --- Dark text ---
  textPrimary: "#F4F4F5",
  textSecondary: "#A8A8B3",
  textHint: "#7A7A86",
  textInverse: "#0B0B0D",

  // --- Light surfaces (off-white hangat) ---
  lightBgDeep: "#F5F5F3",
  lightBgSurface: "#FFFFFF",
  lightBgElevated: "#ECECE8",
  lightBgBorder: "#DDDDD7",
  lightBgAlt: "#FAFAF8",

  // --- Light text ---
  lightTextPrimary: "#0B0B0D",
  lightTextSecondary: "#4A4A53",
  lightTextHint: "#6E6E79",
  lightTextInverse: "#FFFFFF",

  // --- Overlay & soft surfaces ---
  overlayDark: "rgba(11, 11, 13, 0.55)",
  overlayLight: "rgba(15, 23, 42, 0.18)",
  primarySoftDark: "#2B234C",
  primarySoftLight: "#F1E8FF",
  onPrimary: "#FFFFFF",
  successStrong: "#15803D",
} as const;

// ─────────────────────────────────────────
// DARK THEME (default)
// ─────────────────────────────────────────
export const darkTheme = {
  // Backgrounds
  background: palette.bgDeep,
  backgroundElement: palette.bgSurface,
  backgroundSelected: palette.bgElevated,
  surface: palette.bgSurface,
  elevated: palette.bgElevated,
  border: palette.bgBorder,
  surfaceAlt: palette.bgAlt,
  overlay: palette.overlayDark,

  // Primary
  primary: palette.violet,
  primaryHover: palette.violetHover,
  primaryLabel: palette.violetLabel,
  primaryMuted: palette.violetMuted,
  primarySoft: palette.primarySoftDark,
  onPrimary: palette.onPrimary,

  // Semantic colors
  xp: palette.teal,
  xpProgress: palette.tealProgress,
  achievement: palette.gold,
  achievementGlow: palette.goldGlow,
  combo: palette.orange,
  comboSecondary: palette.orangeSecondary,
  danger: palette.danger,
  success: palette.teal,
  successStrong: palette.tealProgress,
  successSoft: palette.tealSoftDark,
  warning: palette.gold,
  warningSoft: palette.goldSoftDark,

  // Text
  text: palette.textPrimary,
  textSecondary: palette.textSecondary,
  textHint: palette.textHint,
  textInverse: palette.textInverse,
} as const;

// ─────────────────────────────────────────
// LIGHT THEME
// ─────────────────────────────────────────
export const lightTheme = {
  // Backgrounds
  background: palette.lightBgDeep,
  backgroundElement: palette.lightBgSurface,
  backgroundSelected: palette.lightBgElevated,
  surface: palette.lightBgSurface,
  elevated: palette.lightBgElevated,
  border: palette.lightBgBorder,
  surfaceAlt: palette.lightBgAlt,
  overlay: palette.overlayLight,

  // Primary
  primary: palette.violet,
  primaryHover: palette.violetHover,
  primaryLabel: palette.violetLabelLight,
  primaryMuted: palette.violetMuted,
  primarySoft: palette.primarySoftLight,
  onPrimary: palette.onPrimary,

  // Semantic colors
  xp: palette.tealDeep,
  xpProgress: palette.tealProgressLight,
  achievement: palette.goldDeep,
  achievementGlow: palette.goldGlow,
  combo: palette.orange,
  comboSecondary: palette.orangeSecondary,
  danger: palette.danger,
  success: palette.tealDeep,
  successStrong: palette.successStrong,
  successSoft: palette.tealSoft,
  warning: palette.goldDeep,
  warningSoft: palette.goldSoft,

  // Text
  text: palette.lightTextPrimary,
  textSecondary: palette.lightTextSecondary,
  textHint: palette.lightTextHint,
  textInverse: palette.lightTextInverse,
} as const;

// ─────────────────────────────────────────
// THEME TYPE
// ─────────────────────────────────────────
export type AppTheme = {
  background: string;
  backgroundElement: string;
  backgroundSelected: string;
  surface: string;
  elevated: string;
  border: string;
  surfaceAlt: string;
  overlay: string;
  primary: string;
  primaryHover: string;
  primaryLabel: string;
  primaryMuted: string;
  primarySoft: string;
  onPrimary: string;
  xp: string;
  xpProgress: string;
  achievement: string;
  achievementGlow: string;
  combo: string;
  comboSecondary: string;
  danger: string;
  success: string;
  successStrong: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  text: string;
  textSecondary: string;
  textHint: string;
  textInverse: string;
};

export const Colors = {
  dark: darkTheme,
  light: lightTheme,
} as const;

// ─────────────────────────────────────────
// SPACING
// ─────────────────────────────────────────
export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

// ─────────────────────────────────────────
// BORDER RADIUS
// ─────────────────────────────────────────
export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

// ─────────────────────────────────────────
// TYPOGRAPHY
// ─────────────────────────────────────────
export const fontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
  xxl: 28,
  display: 36,
} as const;

export const fontWeight = {
  regular: "400" as const,
  medium: "500" as const,
  semibold: "600" as const,
  bold: "700" as const,
  extrabold: "800" as const,
};
