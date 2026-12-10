import type { Episode } from "./worklist-types";
import type { EpisodesWords } from "./worklist-words";
import { dayInZone, dayText, fillWords, timeText } from "./format-figures";

const isDay = (value: string) => value.length === 10;

const dayOf = (value: string, zone: string) =>
  isDay(value) ? dayText(value) : dayInZone(value, zone);

export function whenText(
  episode: Episode,
  zone: string,
  words: EpisodesWords,
): string {
  const { own } = words;
  const start = isDay(episode.start)
    ? dayText(episode.start)
    : `${dayInZone(episode.start, zone)} ${timeText(episode.start, zone)}`;
  if (!episode.end) return fillWords(own.stillOpen, { start });
  const sameDay = dayOf(episode.start, zone) === dayOf(episode.end, zone);
  if (sameDay && isDay(episode.end)) return dayText(episode.end);
  if (sameDay) {
    return fillWords(own.sameDay, {
      day: dayOf(episode.start, zone),
      from: timeText(episode.start, zone),
      to: timeText(episode.end, zone),
    });
  }
  return fillWords(own.range, { start, end: dayOf(episode.end, zone) });
}

export function sparkDays(lastDay: string, count: number): string[] {
  const last = Date.parse(`${lastDay}T00:00:00Z`);
  return Array.from({ length: count }, (_, index) =>
    new Date(last - (count - 1 - index) * 86_400_000)
      .toISOString()
      .slice(0, 10),
  );
}

export function episodeIndex(days: readonly string[], from: string | null) {
  return from ? days.indexOf(from) : -1;
}
// The words of an episode card (E6 §4): when it ran, in days or hours in the workspace zone, and the days behind its sparkline.
