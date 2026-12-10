import {
  displayName,
  fillTemplate,
  formatClock,
  formatEither,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { Branding, BrandingLogo } from "../schemas/branding-schema";
import type { BrandingWords } from "./branding-words";
import { megabytes } from "./logo-checks";

export function logoSizeLine(logo: BrandingLogo, words: BrandingWords) {
  return fillTemplate(words.card.sizeLine, {
    size: megabytes(logo.size_bytes),
    width: logo.width_px,
    height: logo.height_px,
  });
}

export function logoUploadedLine(
  logo: BrandingLogo,
  zone: string,
  words: BrandingWords,
) {
  return fillTemplate(words.card.uploadedLine, {
    day: formatInstantDayWithYear(logo.uploaded_at, zone),
    time: formatClock(logo.uploaded_at, zone),
    name: displayName(logo.uploaded_by.name),
  });
}

export function viewOnlyLine(
  branding: Branding,
  words: BrandingWords,
): string | null {
  if (branding.allowed_actions.includes("edit")) return null;
  const held = branding.withheld_actions.find(
    ({ action }) => action === "edit",
  );
  const roles = (held?.required_roles ?? []).map((role) => `${role}s`);
  if (!roles.length) return held?.reason ?? words.banners.forbidden;
  return fillTemplate(words.viewOnly.line, { roles: formatEither(roles) });
}
// J20's lines (J20 §8): the logo's size and pixels, who uploaded it and when in the workspace zone, and who can change the branding.
