import { type AppError } from "@/lib/errors";
import { displayName, fillTemplate } from "@/lib/format";

import type { NameProblem } from "../schemas/branding-schema";
import type { BrandingWords } from "./branding-words";

export type BrandingBanner = {
  tone: "warning" | "critical";
  lead?: string;
  message: string;
  locked: boolean;
};

export type BrandingFailure =
  | { to: "name"; message: string }
  | { to: "logo"; message: string }
  | { to: "banner"; banner: BrandingBanner }
  | { to: "toast"; message: string; seconds: number };

function logoLine(error: AppError, words: BrandingWords): string | null {
  const detail = error.fields.logo?.[0];
  if (detail) return displayName(detail);
  if (error.status === 415) return words.rules.wrongType;
  if (error.status === 413) return words.rules.tooLarge;
  return null;
}

export function brandingFailureOf(
  error: AppError,
  words: BrandingWords,
): BrandingFailure {
  const name = error.fields.display_name?.[0];
  if (name) return { to: "name", message: displayName(name) };
  const logo = logoLine(error, words);
  if (logo) return { to: "logo", message: logo };
  const { banners } = words;
  if (error.kind === "conflict") {
    const banner = { tone: "warning" as const, locked: false };
    return {
      to: "banner",
      banner: {
        ...banner,
        lead: banners.conflictLead,
        message: banners.conflict,
      },
    };
  }
  if (error.kind === "rate_limited") {
    const seconds = error.retryAfter ?? 0;
    const message = fillTemplate(words.toasts.rateLimited, { seconds });
    return { to: "toast", message, seconds };
  }
  const locked = error.kind === "permission";
  const message = locked ? banners.forbidden : banners.saveFailed;
  return { to: "banner", banner: { tone: "critical", message, locked } };
}

export const partialBanner = (words: BrandingWords): BrandingBanner => ({
  tone: "warning",
  lead: words.banners.partialLead,
  message: words.banners.partial,
  locked: false,
});

export function nameText(
  message: string | undefined,
  words: BrandingWords,
): string | undefined {
  if (!message) return undefined;
  const known: Record<NameProblem, string> = words.rules;
  return known[message as NameProblem] ?? message;
}
// Where a refused J20 write shows (J20 §7, §8): the name or logo line, the conflict, forbidden or failed banner, or the 429 toast.
