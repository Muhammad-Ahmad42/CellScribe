import {
  fillTemplate,
  formatCount,
  formatFigure,
  formatShortDay,
  fractionDigits,
} from "@/lib/format";

import type {
  AvailabilityFigure,
  ManagerOverview,
} from "../schemas/manager-overview-schema";
import type { ManagerOverviewWords } from "./manager-overview-words";

export const WINDOW_DAYS = 14;

export const hasEnoughDays = (overview: ManagerOverview) =>
  overview.days.length >= WINDOW_DAYS;

export function hintOf(
  overview: ManagerOverview,
  words: ManagerOverviewWords,
): string {
  if (!hasEnoughDays(overview)) {
    return fillTemplate(words.health.hintShort, { n: overview.days.length });
  }
  return fillTemplate(words.health.hint, {
    day: overview.day ? formatShortDay(overview.day) : "",
  });
}

export function availabilityText(figure: AvailabilityFigure): string | null {
  return figure.value === null
    ? null
    : formatFigure(figure.value, figure.kpi.unit, 1);
}

export function targetText(
  figure: AvailabilityFigure,
  words: ManagerOverviewWords,
): string {
  if (figure.target === null) return "";
  const shown = formatFigure(
    figure.target,
    figure.kpi.unit,
    Math.max(1, fractionDigits(figure.target)),
  );
  return fillTemplate(words.cards.target, { target: shown });
}

export const countText = (value: number | null) =>
  value === null ? null : formatCount(value);
// H1's figures as the cards and the table write them (H1 §8): the availability with its unit, the target, counts and the window's hint.
