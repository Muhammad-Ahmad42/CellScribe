import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { displayName, formatNumber } from "@/lib/format";

import { dayText, fill } from "../lib/cell-page-figures";
import type { CellDetail } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageMissing } from "./cell-page-missing";

type CellPageAboutProps = { cell: CellDetail; words: CellPageWords };

type Entry = [string, ReactNode];

const COORDINATE_PLACES = 4;

function missing(words: CellPageWords, reason: string) {
  return (
    <CellPageMissing
      text={words.dash}
      reason={reason}
      noValue={words.noValue}
    />
  );
}

function entriesOf(cell: CellDetail, words: CellPageWords): Entry[] {
  const { about } = words;
  const known = (value: string | number | null) =>
    value === null ? missing(words, about.notOnRecord) : String(value);
  const { site } = cell;
  const place =
    site && site.lat !== null && site.lon !== null
      ? [site.lat, site.lon]
          .map((value) => formatNumber(value, COORDINATE_PLACES))
          .join(", ")
      : missing(words, about.noCoordinates);
  const azimuth =
    cell.azimuth_deg === null
      ? missing(words, about.noAzimuth)
      : fill(about.degrees, { degrees: String(cell.azimuth_deg) });
  const groups = cell.groups.map((group) => displayName(group.name));
  return [
    [about.site, site ? site.code : missing(words, words.noSite)],
    [about.sector, known(cell.sector)],
    [about.band, known(cell.band)],
    [about.technology, cell.rat],
    [about.pci, known(cell.pci)],
    [about.azimuth, azimuth],
    [about.coordinates, place],
    [about.groups, groups.join(", ") || about.noGroups],
    [about.firstSeen, dayText(cell.first_seen)],
    [about.lastSeen, dayText(cell.last_seen)],
  ];
}

export function CellPageAbout({ cell, words }: CellPageAboutProps) {
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={words.about.title}>
        <CardHead title={words.about.title} />
        <dl className="grid gap-x-6 gap-y-4 tablet:grid-cols-2">
          {entriesOf(cell, words).map(([term, value]) => (
            <div key={term} className="flex min-w-0 flex-col gap-1">
              <dt className="text-meta text-text-muted">{term}</dt>
              <dd className="tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Card>
  );
}
// D5's About this cell (D5 §4): what the cell is and where it sits; a missing field is a dash with its reason.
