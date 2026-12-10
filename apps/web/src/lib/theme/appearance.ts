export type Mode = "dark" | "light";
export type Appearance = { mode: Mode; solid: boolean };

export const THEMES = ["dark", "light", "dark-solid", "light-solid"] as const;
export type ThemeName = (typeof THEMES)[number];

export const DEFAULT_THEME: ThemeName = "dark";
export const THEME_STORAGE_KEY = "cellscribe-appearance";
export const GROUND = "image";
export const GROUND_HEADER = "x-cellscribe-ground";

export function groundFor(pathname: string): typeof GROUND | "none" {
  return pathname === "/gallery" || pathname.startsWith("/gallery/")
    ? "none"
    : GROUND;
}

export function themeName({ mode, solid }: Appearance): ThemeName {
  return solid ? `${mode}-solid` : mode;
}

export function readAppearance(name: string | undefined): Appearance {
  const known = THEMES.find((theme) => theme === name) ?? DEFAULT_THEME;
  return {
    mode: known.startsWith("light") ? "light" : "dark",
    solid: known.endsWith("-solid"),
  };
}
// The four stored appearances, written as is to data-theme, and which pages sit on the image ground (the gallery does not).
