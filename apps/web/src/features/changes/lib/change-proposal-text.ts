import {
  fillTemplate,
  formatClock,
  formatEither,
  formatFigure,
  formatInstantDayWithYear,
  weekdayName,
} from "@/lib/format";

import type { ChangeProposal } from "../schemas/change-proposal-schema";
import type { ProposalWords } from "./change-proposal-words";

export function atValues(value: string, zone: string) {
  return {
    day: formatInstantDayWithYear(value, zone),
    time: formatClock(value, zone),
    zone,
  };
}

export const rolesText = (roles: readonly string[]) => formatEither(roles);

const hour = (value: number) => `${String(value).padStart(2, "0")}:00`;

function daysText(weekdays: readonly number[], words: ProposalWords) {
  const days = [...weekdays].sort((a, b) => a - b);
  const short = (day: number) => weekdayName(day).slice(0, 3);
  const first = days[0] ?? 1;
  const last = days.at(-1) ?? first;
  const run = days.length > 2 && last - first === days.length - 1;
  if (!run) return days.map(short).join(", ");
  return fillTemplate(words.change.dayRange, {
    first: short(first),
    last: short(last),
  });
}

export function windowText(
  window: ChangeProposal["window"],
  zone: string,
  words: ProposalWords,
) {
  if (!window) return words.change.noWindow;
  return fillTemplate(words.change.windowValue, {
    start: hour(window.start_hour),
    end: hour(window.end_hour),
    days: daysText(window.weekdays, words),
    zone,
  });
}

export const valueWithUnit = (value: string, unit: string | null) =>
  unit ? `${value} ${unit}` : value;

export function guardrailFigure(value: number, unit: string) {
  return formatFigure(value, unit, 1);
}
// D14's text (D14 §6): the day and time in the named zone, the window and its days, a value with its unit and a KPI's figure.
