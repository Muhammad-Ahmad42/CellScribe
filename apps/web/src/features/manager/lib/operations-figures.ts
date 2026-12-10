import { fillTemplate, formatShortDay } from "@/lib/format";

import type { DayScore, Operations } from "../schemas/operations-schema";
import type { OperationsWords } from "./operations-words";

export const rangeText = (view: Operations, words: OperationsWords) =>
  fillTemplate(words.range, {
    from: formatShortDay(view.from),
    to: formatShortDay(view.to),
  });

export const isShort = (view: Operations) =>
  view.days_with_data < view.days_in_period;

export function hintText(view: Operations, words: OperationsWords) {
  if (!isShort(view)) return words.health.hint;
  return fillTemplate(words.health.hintShort, {
    n: view.days_with_data,
    days: view.days_in_period,
  });
}

export function latestScore(days: readonly DayScore[]): DayScore | null {
  return days.findLast((each) => each.score !== null) ?? null;
}

export const ofTotal = (words: OperationsWords, n: number, total: number) =>
  fillTemplate(words.cards.ofTotal, { n, total });
// H3's figures as the cards write them (H3 §8): the range, the data-health hint, the latest score and "n of total".
