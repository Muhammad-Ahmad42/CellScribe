import { displayName, pluralTemplate } from "@/lib/format";

import {
  countText,
  dayTime,
  differenceText,
  figureText,
  fill,
  longDayTime,
  pText,
} from "./verification-figures";
import type {
  ChangeDetail,
  VerificationKpi,
  VerificationResult,
} from "./verification-types";
import type { VerificationWords } from "./verification-words";

export function cellsText(count: number, words: VerificationWords) {
  return pluralTemplate(
    { one: words.cellsOne, other: words.cellsOther },
    count,
  );
}

function whenText(
  change: ChangeDetail,
  zone: string,
  words: VerificationWords,
) {
  if (change.done_at)
    return fill(words.metaDone, longDayTime(change.done_at, zone));
  if (change.planned_at) {
    return fill(words.metaPlanned, longDayTime(change.planned_at, zone));
  }
  return null;
}

export function metaText(
  change: ChangeDetail,
  zone: string,
  words: VerificationWords,
): string {
  const origin =
    change.origin === "email" || !change.registered_by
      ? words.metaEmail
      : fill(words.metaPerson, {
          name: displayName(change.registered_by.name),
        });
  return [
    cellsText(change.cell_count, words),
    whenText(change, zone, words),
    origin,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function valueText(
  value: number | null,
  unit: string,
  words: VerificationWords,
) {
  return value === null ? words.dash : figureText(value, unit);
}

export function changeText(
  value: number | null,
  unit: string,
  words: VerificationWords,
) {
  return value === null
    ? words.dash
    : differenceText(value, unit, words.beforeAfter.points);
}

export function samplesText(row: VerificationKpi, words: VerificationWords) {
  return fill(words.kpis.samplesLine, {
    before: countText(row.samples.before),
    after: countText(row.samples.after),
    unit: words.kpis[row.samples.unit],
  });
}

export function testText(row: VerificationKpi, words: VerificationWords) {
  const test = words.kpis[row.test];
  if (row.p_value === null) return test;
  return fill(words.kpis.testLine, { test, p: pText(row.p_value) });
}

export function resultWord(
  result: VerificationResult,
  words: VerificationWords,
) {
  return words.results[result];
}

export function instantText(value: string, zone: string, template: string) {
  return fill(template, { ...dayTime(value, zone), zone });
}
// D10's text (D10 §8): the meta line, figures or a dash, the signed change, the test with its p-value, samples and times in the zone.
