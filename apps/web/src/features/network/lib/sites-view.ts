import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { CellRow } from "../schemas/sites-schema";
import type { SitesWords } from "./sites-words";

export type SitesValue = { text: string; missing: string | null };

export interface SitesRowView {
  id: number;
  name: string;
  rat: string;
  band: SitesValue;
  siteCode: SitesValue;
  coordinates: SitesValue | null;
  region: SitesValue;
  cluster: SitesValue;
  azimuth: SitesValue;
  neighbours: string;
  noSite: boolean;
}

const present = (text: string): SitesValue => ({ text, missing: null });

export const missingValue = (
  words: SitesWords,
  reason: string,
): SitesValue => ({
  text: words.values.dash,
  missing: reason,
});

const coordinate = (value: number) => value.toFixed(4);

function coordinatesOf(row: CellRow, words: SitesWords): SitesValue | null {
  const site = row.site;
  if (!site) return null;
  if (site.lat === null || site.lon === null) {
    return missingValue(words, words.values.noCoordinates);
  }
  return present(`${coordinate(site.lat)}, ${coordinate(site.lon)}`);
}

export function neighboursText(count: number, words: SitesWords): string {
  const { values } = words;
  if (count === 0) return values.noNeighbours;
  return pluralTemplate(
    { one: values.neighboursOne, other: values.neighboursOther },
    count,
  );
}

export function azimuthOf(value: number | null, words: SitesWords): SitesValue {
  if (value === null) return missingValue(words, words.values.noAzimuth);
  return present(fillTemplate(words.values.azimuth, { value: String(value) }));
}

export function sitesRowOf(row: CellRow, words: SitesWords): SitesRowView {
  const { values } = words;
  const group = (ref: CellRow["region"]) =>
    ref ? present(ref.name) : missingValue(words, values.notInGroup);
  return {
    id: row.id,
    name: row.name,
    rat: words.rat[row.rat],
    band: row.band ? present(row.band) : missingValue(words, values.noBand),
    siteCode: row.site
      ? present(row.site.code)
      : missingValue(words, values.noSite),
    coordinates: coordinatesOf(row, words),
    region: group(row.region),
    cluster: group(row.cluster),
    azimuth: azimuthOf(row.azimuth_deg, words),
    neighbours: neighboursText(row.neighbour_count, words),
    noSite: row.site === null,
  };
}

export function withheldReason(
  withheld: readonly {
    action: string;
    reason: string;
    required_roles: string[];
  }[],
  action: string,
  words: SitesWords,
): string | undefined {
  const found = withheld.find((each) => each.action === action);
  if (!found) return undefined;
  if (found.required_roles.length === 0) return found.reason;
  const roles = found.required_roles.join(" or ");
  return fillTemplate(words.manageReason, { roles });
}
// J9's rows as text (J9 §6.1): technology words, coordinates at four places, dashes with reasons, neighbours, withheld reasons.
