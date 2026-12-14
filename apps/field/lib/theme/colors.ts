import { native } from "@cellscribe/tokens/native";

import { useTheme } from "./theme-store";

export function useThemeColors() {
  const set = useTheme() === "midnight" ? native.dark : native.light;
  return {
    bg: set["color-bg"],
    surface: set["color-surface-1"],
    border: set["color-border"],
    borderStrong: set["color-border-strong"],
    text: set["color-text"],
    muted: set["color-text-muted"],
    primary: set["color-primary-text"],
    primaryFill: set["color-primary"],
    switchThumb: set["color-switch-thumb"],
    critical: set["color-critical"],
    neutral: set["color-neutral"],
    onInverse: set["color-on-inverse"],
  };
}
// Theme colours as values, from the tokens, for the few native props that take no class: the tab bar, the status bar and the switch.
