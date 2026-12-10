import {
  fillTemplate,
  formatClock,
  formatInstantDay,
  formatInstantDayWithYear,
  pluralTemplate,
} from "@/lib/format";

import type { ChangeRow } from "../schemas/changes-schema";
import type { ChangesWords } from "./changes-words";

const MAX_NAMES = 10;

export function atText(
  value: string,
  zone: string,
  template: string,
  withYear = true,
): string {
  const day = withYear
    ? formatInstantDayWithYear(value, zone)
    : formatInstantDay(value, zone);
  return fillTemplate(template, { day, time: formatClock(value, zone) });
}

export function cellsText(row: ChangeRow, words: ChangesWords): string {
  const first = row.cells[0]?.name;
  if (row.cell_count === 1 && first) return first;
  return fillTemplate(words.cells.many, { count: row.cell_count });
}

export function cellsTip(row: ChangeRow, words: ChangesWords): string | null {
  if (row.cell_count <= 1) return null;
  const names = row.cells.slice(0, MAX_NAMES).map((cell) => cell.name);
  const rest = row.cell_count - names.length;
  const more =
    rest > 0 ? fillTemplate(words.cells.andMore, { count: rest }) : "";
  return [names.join(", "), more].filter(Boolean).join(" ");
}

export function windowDays(row: ChangeRow, words: ChangesWords): string {
  return pluralTemplate(words.window.days, row.window_days);
}

export function windowTo(
  row: ChangeRow,
  zone: string,
  words: ChangesWords,
): string | null {
  const end = row.after_window_end;
  return end ? atText(end, zone, words.window.to, false) : null;
}

export function doneText(
  row: ChangeRow,
  zone: string,
  words: ChangesWords,
): string | null {
  return row.done_at ? atText(row.done_at, zone, words.when.at) : null;
}

export function cardLines(row: ChangeRow, zone: string, words: ChangesWords) {
  const cells = cellsText(row, words);
  const done = row.done_at
    ? atText(row.done_at, zone, words.card.done)
    : words.when.notDone;
  const count = row.window_days;
  const end = row.after_window_end;
  const window = end
    ? fillTemplate(words.card.window, {
        count,
        day: formatInstantDay(end, zone),
      })
    : fillTemplate(words.card.windowOpen, { count });
  return { when: `${cells} · ${done}`, window };
}
// D9's lines (D9 §6, §10): times in the workspace zone, the cells and their tooltip, the window, and a phone card's two lines.
