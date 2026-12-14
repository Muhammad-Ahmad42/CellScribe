import {
  circleXGlyph,
  clockGlyph,
  type Glyph,
  historyGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import {
  fillTemplate,
  formatCount,
  formatFigure,
  formatShortDay,
  pluralTemplate,
} from "@/lib/format";

import type { LoadHealth } from "../schemas/load-health-schema";
import type { LoadHealthWords } from "./load-health-words";

export type PillSpec = {
  tone: "success" | "warning" | "critical" | "neutral" | "outline";
  icon: Glyph;
  label: string;
};

export type FigureView = { key: string; label: string; value: string | null };

export function periodOf(first: string, last: string): string {
  if (first === last) return formatShortDay(first);
  const [firstDay, firstMonth] = formatShortDay(first).split(" ");
  const [, lastMonth] = formatShortDay(last).split(" ");
  if (firstMonth !== lastMonth) {
    return `${formatShortDay(first)} to ${formatShortDay(last)}`;
  }
  return `${firstDay} to ${formatShortDay(last)}`;
}

export const loadPeriod = (load: LoadHealth) =>
  periodOf(load.period.first_day, load.period.last_day);

export const scoreText = (score: number | null, words: LoadHealthWords) =>
  score === null ? words.metaNoScore : fillTemplate(words.metaScore, { score });

export const cellsExpectedOf = (load: LoadHealth) =>
  load.cells.expected ?? load.cells.reported;

export function metaOf(load: LoadHealth, words: LoadHealthWords): string {
  const files = load.files.filter((file) => file.load_id !== null).length;
  return fillTemplate(words.meta, {
    files: pluralTemplate(words.metaFiles, files),
    reported: load.cells.reported,
    expected: cellsExpectedOf(load),
    score: scoreText(load.health_score, words),
  });
}

const isBelow = ({
  health_score: score,
  health_threshold: limit,
}: LoadHealth) => score !== null && limit !== null && score < limit;

export function pillOf(
  load: LoadHealth,
  words: LoadHealthWords,
): PillSpec | null {
  const { pills } = words;
  if (load.state === "checking") {
    return { tone: "neutral", icon: clockGlyph, label: pills.checking };
  }
  if (load.state === "failed") {
    return { tone: "critical", icon: circleXGlyph, label: pills.failed };
  }
  if (load.state === "superseded") {
    return { tone: "outline", icon: historyGlyph, label: pills.superseded };
  }
  if (!isBelow(load)) return null;
  return { tone: "warning", icon: triangleAlertGlyph, label: pills.below };
}

export const isBelowThreshold = isBelow;

const shareLine = (template: string, value: number | null) =>
  value === null
    ? null
    : fillTemplate(template, { share: formatFigure(value * 100, "%") });

const countLine = (value: number | null) =>
  value === null ? null : formatCount(value);

export function figuresOf(
  load: LoadHealth,
  words: LoadHealthWords,
): FigureView[] {
  const { summary: text } = words;
  const { figures } = load;
  return [
    {
      key: "slashZero",
      label: text.slashZero,
      value: shareLine(text.slashZeroValue, figures.slash_zero_share),
    },
    {
      key: "missing",
      label: text.missingCellDays,
      value: countLine(figures.missing_cell_days),
    },
    {
      key: "outages",
      label: text.outages,
      value: shareLine(text.outagesValue, figures.outage_share),
    },
    {
      key: "late",
      label: text.lateFiles,
      value: countLine(figures.late_files),
    },
    {
      key: "duplicates",
      label: text.duplicates,
      value: countLine(figures.duplicates_refused),
    },
    {
      key: "nil",
      label: text.nil,
      value: shareLine(text.nilValue, figures.nil_share),
    },
  ];
}

export const dashReason = (load: LoadHealth, words: LoadHealthWords) =>
  load.health_missing?.text ?? words.summary.dashFallback;

export const isFailing = (load: LoadHealth) =>
  load.state === "failed" || load.files.some((file) => file.state === "failed");
// E4's page-level views (E4 §4, §8): the period, meta line, title pill and the six figures with their dashes.
