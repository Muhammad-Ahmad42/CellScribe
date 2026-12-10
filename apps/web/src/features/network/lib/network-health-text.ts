import {
  fillTemplate,
  formatFigure,
  formatShortDay,
  pluralTemplate,
} from "@/lib/format";

import type {
  HeatmapRowData,
  HeatmapSquare,
} from "../schemas/network-health-schema";
import type { NetworkHealthWords } from "./network-health-words";

const LEVEL_KEYS = ["normal", "slight", "below", "far"] as const;

export function levelWord(level: number, words: NetworkHealthWords) {
  return words.levels[LEVEL_KEYS[level] ?? "normal"];
}

export function gapWord(square: HeatmapSquare, words: NetworkHealthWords) {
  const { gap, normal_days: days } = square;
  if (gap === "no_normal_yet" && days) {
    return fillTemplate(words.gaps.no_normal_yet, days);
  }
  return words.gaps[gap ?? "no_data"];
}

export function squareWord(square: HeatmapSquare, words: NetworkHealthWords) {
  if (square.level === null) return gapWord(square, words);
  const level = levelWord(square.level, words);
  return square.critical ? `${level}, ${words.criticalDay}` : level;
}

export function squareDetail(square: HeatmapSquare, words: NetworkHealthWords) {
  const { below, total, worst } = square;
  if (below !== null && total !== null) {
    return fillTemplate(words.belowOf, { below, total });
  }
  if (!worst || worst.value === null || worst.normal === null) return null;
  const { unit } = worst.kpi;
  return fillTemplate(words.worst, {
    kpi: worst.kpi.name,
    value: formatFigure(worst.value, unit),
    normal: formatFigure(worst.normal, unit),
  });
}

export function squareTitle(square: HeatmapSquare, words: NetworkHealthWords) {
  const detail = squareDetail(square, words);
  const day = formatShortDay(square.day);
  const word = squareWord(square, words);
  return [day, word, detail].filter(Boolean).join(" · ");
}

function dayList(days: readonly string[], and: string) {
  const parts = days.map(formatShortDay);
  const months = parts.map((part) => part.split(" ")[1] ?? "");
  const numbers = parts.map((part) => part.split(" ")[0] ?? "");
  const sameMonth = months.every((month) => month === months[0]);
  const shown = sameMonth ? numbers : parts;
  const head = shown.slice(0, -1).join(", ");
  const list =
    shown.length > 1 ? `${head}${and}${shown.at(-1)}` : (shown[0] ?? "");
  return sameMonth ? `${list} ${months[0] ?? ""}` : list;
}

function group(squares: readonly HeatmapSquare[], words: NetworkHealthWords) {
  const kinds = new Map<string, { text: string; days: string[] }>();
  const add = (key: string, text: string, day: string) => {
    const held = kinds.get(key) ?? { text, days: [] };
    held.days.push(day);
    kinds.set(key, held);
  };
  for (const square of squares) {
    if (square.level === null) {
      const gap = gapWord(square, words);
      add(
        `gap:${gap}`,
        fillTemplate(words.rowSaid.gap, { gap, days: "{days}" }),
        square.day,
      );
      continue;
    }
    const level = levelWord(square.level, words).toLowerCase();
    if (square.level > 0) {
      add(
        `level:${square.level}`,
        fillTemplate(words.rowSaid.level, { level, days: "{days}" }),
        square.day,
      );
    }
    if (square.critical) {
      add(
        "critical",
        fillTemplate(words.rowSaid.critical, { days: "{days}" }),
        square.day,
      );
    }
  }
  return [...kinds.entries()].sort(([a], [b]) => b.localeCompare(a));
}

export function rowSentence(row: HeatmapRowData, words: NetworkHealthWords) {
  const { squares } = row;
  const said = words.rowSaid;
  const first = squares[0];
  if (
    first &&
    first.level === null &&
    squares.every((s) => s.gap === first.gap)
  ) {
    const gap = gapWord(first, words);
    const parts = fillTemplate(said.allGap, {
      gap: gap.toLowerCase(),
      count: squares.length,
    });
    return fillTemplate(said.line, { name: row.name, parts });
  }
  const normal = squares.filter((s) => s.level === 0 && !s.critical).length;
  const parts = group(squares, words).map(([, { text, days }]) =>
    text.replace("{days}", dayList(days, words.and)),
  );
  const other = normal ? pluralTemplate(said.otherNormal, normal) : "";
  const tail = parts.length
    ? other
    : fillTemplate(said.allNormal, { count: squares.length });
  const body = [parts.join(", "), tail].filter(Boolean).join("; ");
  return fillTemplate(said.line, { name: row.name, parts: body });
}
// D6's words for a square and a row (D6 §8, §12): its level or gap, its detail, its tooltip, and the sentence a row's squares read as.
