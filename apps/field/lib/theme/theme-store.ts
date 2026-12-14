import { colorScheme } from "nativewind";
import { create } from "zustand";

import type { ThemeName } from "@/lib/preferences/preferences-schema";
import { preferencesService } from "@/lib/preferences/services";

export type { ThemeName };

type ThemeState = {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
};

function apply(theme: ThemeName): void {
  colorScheme.set(theme === "midnight" ? "dark" : "light");
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: "daylight",
  setTheme: (theme) => {
    apply(theme);
    set({ theme });
    void preferencesService.writePreferences({ theme });
  },
}));

export async function applyStoredTheme(): Promise<void> {
  apply(useThemeStore.getState().theme);
  const { theme } = await preferencesService.readPreferences();
  apply(theme);
  useThemeStore.setState({ theme });
}

export const useTheme = () => useThemeStore((state) => state.theme);
export const useSetTheme = () => useThemeStore((state) => state.setTheme);
// The phone's theme: Daylight by default (P91), Midnight from K9, kept in the preferences and applied through NativeWind's colour scheme.
