import { native } from "@cellscribe/tokens/native";

const dp = (value: string): number => Number.parseFloat(value);

const light = native.light;

const TOAST_LIFETIME = 5000;

export const metrics = {
  target: dp(light["spacing-target-field"]),
  icon: {
    sm: dp(light["spacing-icon-sm"]),
    md: dp(light["spacing-icon"]),
    lg: dp(light["spacing-icon-lg"]),
    xl: dp(light["spacing-icon-xl"]),
  },
  controlSm: dp(light["spacing-control-sm"]),
  logo: dp(light["spacing-logo-lg"]),
  duration: {
    fast: dp(light["dur-fast"]),
    panel: dp(light["dur-panel"]),
    toast: TOAST_LIFETIME,
  },
} as const;

export type IconSize = keyof typeof metrics.icon;

export function hitSlopFor(size: number): number {
  return Math.max(0, (metrics.target - size) / 2);
}
// Numbers from the tokens for what classes cannot reach: icons, the 48 dp target, durations, and the toast's stay (no token).
