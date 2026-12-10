import * as z from "@/lib/zod";

import { NO_PUBLIC_SETTINGS, type PublicSettings } from "../public-settings";

export type AddressScheme = "https:" | "mailto:";

function reaches(url: URL): boolean {
  return url.protocol === "mailto:"
    ? url.pathname.includes("@")
    : url.hostname.length > 0;
}

export function safeAddress(
  value: unknown,
  schemes: readonly AddressScheme[],
): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.trim());
    const allowed = schemes.some((scheme) => scheme === url.protocol);
    return allowed && reaches(url) ? url.href : null;
  } catch {
    return null;
  }
}

const addressOf = (schemes: readonly AddressScheme[]) =>
  z.pipe(
    z.unknown(),
    z.transform((value) => safeAddress(value, schemes)),
  );

export const publicSettingsSchema = z.object({
  supportUrl: addressOf(["https:", "mailto:"]),
  statusUrl: addressOf(["https:"]),
  privacyUrl: addressOf(["https:"]),
  singleSignOn: z.pipe(
    z.unknown(),
    z.transform((value) => value === true),
  ),
});

export function parsePublicSettings(value: unknown): PublicSettings {
  const parsed = publicSettingsSchema.safeParse(value);
  return parsed.success ? parsed.data : NO_PUBLIC_SETTINGS;
}
// The public deployment settings (06 Q24, P97, A1-Q1): support by https or mailto, status and privacy by https, else none.
