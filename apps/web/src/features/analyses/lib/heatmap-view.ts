import type { ChartTableData } from "@/components/data-viz/chart-table";
import type { HeatmapDay, HeatmapRow } from "@/components/data-viz/heatmap";
import { fillTemplate, formatShortDay } from "@/lib/format";

import type { NetworkHealth } from "../schemas/network-schema";
import type { AnalysesWords } from "./analyses-words";

type HealthWords = AnalysesWords["health"];

const LEVEL_KEYS = ["none", "low", "mid", "far"] as const;
const LEVELS = [0, 1, 2, 3] as const;

function joined(items: readonly string[], and: string): string {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")}${and}${items.at(-1)}`;
}

function shortDays(days: readonly string[], and: string): string {
  const parts = days.map(formatShortDay);
  const month = parts.map((part) => part.split(" ")[1]);
  const oneMonth = month.every((name) => name === month[0]);
  if (!oneMonth || parts.length < 2) return joined(parts, and);
  const numbers = parts.map((part) => part.split(" ")[0] ?? "");
  return `${joined(numbers, and)} ${month[0]}`;
}

export function heatmapRows(health: NetworkHealth): HeatmapRow[] {
  return health.groups.map((group) => ({
    label: group.name,
    days: group.days.map((day): HeatmapDay => ({
      level: LEVELS[day.level ?? 0] ?? 0,
      critical: day.critical,
      missing: day.level === null,
    })),
  }));
}

function rangeOf(health: NetworkHealth, words: HealthWords): string {
  const from = formatShortDay(health.from);
  const to = formatShortDay(health.to);
  const [number = "", month] = from.split(" ");
  const start = month === to.split(" ")[1] ? number : from;
  return fillTemplate(words.range, { from: start, to });
}

export function heatmapLabel(health: NetworkHealth, words: HealthWords) {
  const base = fillTemplate(words.label, {
    groups: health.groups.length,
    days: health.groups[0]?.days.length ?? 0,
    range: rangeOf(health, words),
  });
  const critical = health.groups
    .map((group) => ({
      group: group.name,
      days: group.days.filter((day) => day.critical).map((day) => day.day),
    }))
    .filter((entry) => entry.days.length > 0)
    .map((entry) =>
      fillTemplate(words.groupDays, {
        group: entry.group,
        days: shortDays(entry.days, words.and),
      }),
    );
  if (critical.length === 0) return base;
  return base + fillTemplate(words.criticalDays, { list: critical.join(", ") });
}

export function heatmapTable(
  health: NetworkHealth,
  words: HealthWords,
): ChartTableData {
  const days = health.groups[0]?.days ?? [];
  return {
    caption: words.caption,
    columns: [words.group, ...days.map((day) => formatShortDay(day.day))],
    rows: health.groups.map((group) => ({
      label: group.name,
      cells: group.days.map((day) => {
        if (day.level === null) return words.noData;
        const level = words.levels[LEVEL_KEYS[day.level] ?? "none"];
        return day.critical
          ? fillTemplate(words.criticalCell, { level })
          : level;
      }),
    })),
  };
}
// D1's network health in the Heatmap's terms (D1 §12): its rows, its name listing the critical days, and its table view in words.
