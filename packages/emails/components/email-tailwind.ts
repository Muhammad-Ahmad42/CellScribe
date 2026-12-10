import { email } from "@cellscribe/tokens/email";
import { pixelBasedPreset, type TailwindConfig } from "react-email";

type TypeSetting = [string, { lineHeight: string; fontWeight: string; letterSpacing?: string }];

const tokens: Readonly<Record<string, string>> = email.tokens;

function token(name: string): string {
  const value = tokens[name];
  if (value === undefined) throw new Error(`Unknown email token ${name}`);
  return value;
}

function typeSetting(name: string): TypeSetting {
  const settings = { lineHeight: token(`${name}--line-height`), fontWeight: token(`${name}--font-weight`) };
  const tracking = tokens[`${name}--letter-spacing`];
  return [token(name), tracking === undefined ? settings : { ...settings, letterSpacing: tracking }];
}

function pick(prefix: string, names: readonly string[]): Record<string, string> {
  return Object.fromEntries(names.map((name) => [name, token(`${prefix}${name}`)]));
}

const colourNames = [
  "bg",
  "surface-2",
  "text",
  "text-muted",
  "border",
  "primary",
  "on-primary",
  "primary-text",
  "warning",
  "warning-soft",
  "critical",
  "critical-soft",
] as const;

const typeNames = ["page-title", "card-heading", "section-heading", "wordmark", "prose", "prose-figure", "secondary", "control", "meta"] as const;

const pixels = (value: number): string => `${value}px`;

export const emailTailwindConfig = {
  presets: [pixelBasedPreset],
  theme: {
    screens: { narrow: pixels(email.narrow) },
    colors: { transparent: "transparent", ...pick("color-", colourNames) },
    fontFamily: { sans: token("font-sans") },
    fontSize: Object.fromEntries(typeNames.map((name) => [name, typeSetting(`text-${name}`)])),
    extend: {
      borderRadius: pick("radius-", ["sm", "md", "lg"]),
      spacing: {
        ...pick("spacing-", ["0", "1", "2", "3", "4", "6", "8", "12"]),
        hairline: token("spacing-hairline"),
        "control-touch": token("spacing-control-touch"),
        "logo-sm": token("spacing-logo-sm"),
        logo: token("spacing-control"),
        "brand-logo": token("container-brand-logo"),
        "email-width": pixels(email.width),
        "email-narrow": pixels(email.narrow),
      },
      maxWidth: { "email-width": pixels(email.width), "email-narrow": pixels(email.narrow), "brand-logo": token("container-brand-logo") },
    },
  },
} satisfies TailwindConfig;
// Tailwind setup for the emails: Daylight's colours, spacing, radii and type from the email tokens, on the pixel preset.
