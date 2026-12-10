import {
  readAppearance,
  THEME_STORAGE_KEY,
  type ThemeName,
  themeName,
} from "./appearance";

export function storedThemeName(): ThemeName {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return themeName(readAppearance(stored ?? undefined));
  } catch {
    return themeName(readAppearance(undefined));
  }
}
// The appearance the person stored, read once for pages that live outside the theme provider, such as the global error page.
