import { useThemeStore } from "@/store/useThemeStore";

export interface AppColors {
  isDark: boolean;
  bg: string;
  card: string;
  cardAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textFaint: string;
  accent: string;
  accentBorder: string;
  accentText: string;
  primaryBtn: string;
  primaryBtnText: string;
  navBg: string;
  navBorder: string;
  income: string;
  incomeBg: string;
  expense: string;
  expenseBg: string;
  transfer: string;
  transferBg: string;
}

const LIGHT_COLORS: AppColors = {
  isDark: false,
  bg: "#F7F7F5",
  card: "#FFFFFF",
  cardAlt: "#F2F1EC",
  border: "#EAEAE5",
  text: "#121214",
  textMuted: "#71717A",
  textFaint: "#A1A1AA",
  accent: "#FFC83B",
  accentBorder: "#E8BC52",
  accentText: "#121214",
  primaryBtn: "#121214",
  primaryBtnText: "#FFFFFF",
  navBg: "#121214",
  navBorder: "#27272A",
  income: "#059669",
  incomeBg: "#E6FBF2",
  expense: "#E11D48",
  expenseBg: "#FEECEB",
  transfer: "#3B82F6",
  transferBg: "#EBF4FF",
};

const DARK_COLORS: AppColors = {
  isDark: true,
  bg: "#0B0B0D",
  card: "#16161A",
  cardAlt: "#1F1F26",
  border: "#272730",
  text: "#F4F4F6",
  textMuted: "#A1A1AA",
  textFaint: "#71717A",
  accent: "#FFC83B",
  accentBorder: "#E8BC52",
  accentText: "#121214",
  primaryBtn: "#FFC83B",
  primaryBtnText: "#121214",
  navBg: "#16161A",
  navBorder: "#2A2A34",
  income: "#34D399",
  incomeBg: "#0D2B22",
  expense: "#FB7185",
  expenseBg: "#2E151B",
  transfer: "#60A5FA",
  transferBg: "#152338",
};

export function useAppTheme(): AppColors {
  const mode = useThemeStore((s) => s.mode);
  return mode === "dark" ? DARK_COLORS : LIGHT_COLORS;
}
