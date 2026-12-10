"use client";

import { useTheme } from "next-themes";

import { readAppearance, themeName, type Mode } from "./appearance";

export function useAppearance() {
  const { theme, setTheme } = useTheme();
  const appearance = readAppearance(theme);
  return {
    ...appearance,
    setMode: (mode: Mode) => setTheme(themeName({ ...appearance, mode })),
    setSolid: (solid: boolean) => setTheme(themeName({ ...appearance, solid })),
  };
}
// Reads and changes the appearance: the theme mode and the solid-surfaces setting of P43, kept together.
