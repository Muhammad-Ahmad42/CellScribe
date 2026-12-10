import {
  formatClock,
  formatDayWithYear,
  formatInstantDayWithYear,
  pluralTemplate,
} from "@/lib/format";

import type { EpisodeCell, EpisodeDetail } from "./episode-types";
import type { EpisodeOwnWords } from "./episode-words";
import { countText, fillWords } from "./format-figures";
import type { SharedWords } from "./worklist-words";

export function cellImpact(cell: EpisodeCell, shared: SharedWords): string {
  if (cell.impact_count === null || !cell.impact_unit) return shared.dash;
  return fillWords(shared.impact[cell.impact_unit], {
    count: countText(cell.impact_count),
  });
}

const DAY_MS = 86_400_000;

function lengthOf(start: string, end: string): number {
  const span =
    Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`);
  return Math.round(span / DAY_MS) + 1;
}

export function whenText(
  episode: EpisodeDetail,
  zone: string,
  own: EpisodeOwnWords,
): string {
  const { started_on: start, ended_on: end, started_at: at } = episode;
  if (end) {
    const length = pluralTemplate(
      { one: own.dayOne, other: own.dayMany },
      lengthOf(start, end),
    );
    return fillWords(own.range, {
      start: formatDayWithYear(start),
      end: formatDayWithYear(end),
      length,
    });
  }
  if (!at) return fillWords(own.since, { day: formatDayWithYear(start) });
  return fillWords(own.sinceHour, {
    day: formatInstantDayWithYear(at, zone),
    time: formatClock(at, zone),
  });
}

export function metaText(
  episode: EpisodeDetail,
  zone: string,
  own: EpisodeOwnWords,
): string {
  return fillWords(own.meta, {
    when: whenText(episode, zone, own),
    cells: episode.cell_count,
    sites: episode.site_count,
    kpis: pluralTemplate(
      { one: own.kpiOne, other: own.kpiMany },
      episode.kpis.length,
    ),
  });
}

export function impactLines(
  episode: EpisodeDetail,
  own: EpisodeOwnWords,
): string[] {
  return episode.impact.map(({ kpi_code: code, count, unit }) => {
    const kpi = episode.kpis.find((item) => item.code === code)?.name ?? code;
    return count === null
      ? fillWords(own.impactMissing, { kpi })
      : fillWords(own.impactUnit[unit], { count: countText(count), kpi });
  });
}
// D3's lines in words: when the episode ran in the workspace zone, the header's meta line, and its impact one line per KPI, never summed.
