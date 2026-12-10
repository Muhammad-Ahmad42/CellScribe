import {
  fillTemplate,
  formatCount,
  formatInstantDayWithYear,
} from "@/lib/format";

import type { Licence } from "../schemas/licence-schema";
import type { LicenceWords } from "./licence-words";

export type LicenceBannerView = {
  tone: "warning" | "critical";
  lead: string;
  message: string;
};

export const dayOf = (instant: string, zone: string) =>
  formatInstantDayWithYear(instant, zone);

export function limitText(
  value: number | null,
  template: string,
): string | null {
  return value === null
    ? null
    : fillTemplate(template, { count: formatCount(value) });
}

export function bannerOf(
  licence: Licence,
  words: LicenceWords["banners"],
  zone: string,
): LicenceBannerView | null {
  const date = dayOf(licence.expires_at, zone);
  if (licence.state === "expiring") {
    const lead = fillTemplate(words.expiringLead, { date });
    return { tone: "warning", lead, message: words.expiring };
  }
  if (licence.state === "grace") {
    const readOnlyDate = licence.read_only_from
      ? dayOf(licence.read_only_from, zone)
      : "";
    const lead = fillTemplate(words.graceLead, { date });
    const message = fillTemplate(words.grace, { readOnlyDate });
    return { tone: "critical", lead, message };
  }
  if (licence.state === "read_only") {
    return {
      tone: "critical",
      lead: words.readOnlyLead,
      message: words.readOnly,
    };
  }
  return null;
}
// J19's view helpers (J19 §6, §8): dates in the last workspace's zone, a limit with its unit or null, and the banner each state shows.
