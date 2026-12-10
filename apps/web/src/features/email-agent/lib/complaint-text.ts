import { fillTemplate, formatShortDay } from "@/lib/format";

import type { Complaint } from "../schemas/complaint-schema";
import type { ComplaintWords } from "./complaints-words";

type TimeWords = ComplaintWords["view"]["time"];

export function rangeText(
  days: readonly string[],
  words: TimeWords,
): string | null {
  const first = days[0];
  const last = days.at(-1);
  if (!first || !last) return null;
  const to = formatShortDay(last);
  if (first === last) return to;
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  const start = formatShortDay(first);
  const from = sameMonth ? (start.split(" ")[0] ?? start) : start;
  return fillTemplate(words.range, { from, to });
}

export function windowText(
  window: Complaint["window"],
  words: TimeWords,
): string {
  const days = [window.from_day, window.to_day];
  const range = rangeText(days, words) ?? "";
  const year = window.to_day.slice(0, 4);
  const shown = fillTemplate(words.window, { range, year });
  if (!window.time_of_day) return shown;
  return fillTemplate(words.windowPart, {
    window: shown,
    part: window.time_of_day,
  });
}
// F8's days in words (F8 §6): "15 to 17 Nov" for a run of days, and the window as "15 to 18 Nov 2026 · evenings".
