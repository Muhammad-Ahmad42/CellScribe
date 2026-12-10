import {
  dayDistance,
  fillTemplate,
  formatClock,
  formatInstantDay,
  formatInstantDayWithYear,
  zoneOffset,
} from "@/lib/format";

import type { ReplyWords } from "./reply-words";

export function incomingTimeText(
  at: string,
  zone: string,
  now: number,
  words: ReplyWords["incoming"],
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
// The incoming email's time (F5 §6, §12): "Today 07:05", "Yesterday 21:40" or "17 Nov · 07:05", and its full form with the zone.
