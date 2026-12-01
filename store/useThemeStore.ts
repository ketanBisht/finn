import { create } from "zustand";
import * as SecureStore from "expo-secure-store";
import { colorScheme } from "nativewind";

export type AppThemeMode = "light" | "dark";

const THEME_KEY = "wage_app_theme";

interface ThemeState {
  mode: AppThemeMode;
  hydrated: boolean;
  hydrateTheme: () => Promise<void>;
  setMode: (mode: AppThemeMode) => void;
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>((set, get) => ({
  mode: "light",
  hydrated: false,

  hydrateTheme: async () => {
    try {
      const saved = await SecureStore.getItemAsync(THEME_KEY);
      const next: AppThemeMode = saved === "dark" ? "dark" : "light";
      colorScheme.set(next);
      set({ mode: next, hydrated: true });
    } catch {
      colorScheme.set("light");
      set({ mode: "light", hydrated: true });
    }
  },

  setMode: (mode: AppThemeMode) => {
    colorScheme.set(mode);
    set({ mode });
    SecureStore.setItemAsync(THEME_KEY, mode).catch(() => {});
  },

  toggleTheme: () => {
    const next: AppThemeMode = get().mode === "dark" ? "light" : "dark";
    get().setMode(next);
  },
}));
