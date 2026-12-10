import {
  dayDistance,
  fillTemplate,
  formatClock,
  formatInstantDay,
  formatInstantDayWithYear,
  zoneOffset,
} from "@/lib/format";

import type { QuarantineWords } from "./quarantine-words";

export function heldTimeText(
  at: string,
  zone: string,
  now: number,
  words: QuarantineWords["panel"],
) {
  const time = formatClock(at, zone);
  const distance = dayDistance(at, now, zone);
  const day = formatInstantDay(at, zone);
  const shown =
    distance === "today"
      ? fillTemplate(words.today, { time })
      : distance === "yesterday"
        ? fillTemplate(words.yesterday, { time })
        : fillTemplate(words.dated, { day, time });
  const full = fillTemplate(words.timeName, {
    date: formatInstantDayWithYear(at, zone),
    time,
    zone,
    offset: zoneOffset(zone, now),
  });
  return { shown, full };
}
// A held email's time (F7 §6): "Today 06:05", "Yesterday 21:40" or "16 Nov · 06:05", and its full form naming the zone.
