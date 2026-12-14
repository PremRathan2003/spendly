export const lightColors = {
  bg: "#F6F8FA",
  surface: "#FFFFFF",
  surfaceAlt: "#F0F3F6",
  border: "#E4E8EE",
  text: "#0F172A",
  muted: "#64748B",
  accent: "#22C55E",
  onAccent: "#04130A",
  success: "#16A34A",
  danger: "#DC2626",
  warning: "#D97706",
};

export const darkColors: typeof lightColors = {
  bg: "#0B0F14",
  surface: "#131920",
  surfaceAlt: "#1A222B",
  border: "#232C37",
  text: "#F5F7FA",
  muted: "#8B95A3",
  accent: "#22C55E",
  onAccent: "#04130A",
  success: "#22C55E",
  danger: "#F87171",
  warning: "#FBBF24",
};

export type ThemeColors = typeof lightColors;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 };

export const fonts = {
  regular: "Inter_400Regular",
  medium: "Inter_500Medium",
  semibold: "Inter_600SemiBold",
  bold: "Inter_700Bold",
};

export const typography = {
  display: { fontFamily: fonts.bold, fontSize: 34, letterSpacing: -0.8 },
  title: { fontFamily: fonts.semibold, fontSize: 22, letterSpacing: -0.3 },
  subtitle: { fontFamily: fonts.semibold, fontSize: 16 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21 },
  caption: { fontFamily: fonts.medium, fontSize: 13 },
  label: { fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, textTransform: "uppercase" },
} as const;
