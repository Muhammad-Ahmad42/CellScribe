import type { PillLook } from "@/components/ui/pill";
import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
} from "@/components/ui/icons";
import {
  fillTemplate,
  formatClock,
  formatDayWithYear,
  formatFigure,
  formatNumber,
  formatShortDay,
  pluralTemplate,
} from "@/lib/format";

import type {
  CompliancePack,
  CompliancePackState,
  PackKpi,
} from "../schemas/compliance-pack-schema";
import type { ComplianceWords } from "./compliance-words";

export const PACK_PILLS: Readonly<Record<CompliancePackState, PillLook>> = {
  generating: { tone: "neutral", icon: clockGlyph },
  draft: { tone: "outline" },
  waiting: { tone: "warning", icon: clockGlyph },
  sent: { tone: "success", icon: circleCheckGlyph },
  rejected: { tone: "critical", icon: circleXGlyph },
  expired: { tone: "outline" },
  failed: { tone: "critical", icon: circleXGlyph },
};

export const KPI_PILLS: Readonly<Record<PackKpi["status"], PillLook>> = {
  meets: { tone: "success", icon: circleCheckGlyph },
  below: { tone: "critical", icon: circleXGlyph },
  not_enough_data: { tone: "outline" },
};

const DIGITS = 1;

export function periodText(
  { from, to }: CompliancePack["period"],
  words: ComplianceWords,
): string {
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  const start = sameMonth
    ? String(Number(from.slice(8)))
    : formatShortDay(from);
  return fillTemplate(words.summary.range, {
    from: start,
    to: formatDayWithYear(to),
  });
}

export const leadOf = (label: string) => label.split(" · ")[0] ?? label;

export function metaText(
  pack: CompliancePack,
  zone: string,
  words: ComplianceWords,
): string {
  const { summary } = words;
  const values = {
    lead: leadOf(pack.label),
    period: periodText(pack.period, words),
  };
  if (!pack.built_at) return fillTemplate(summary.metaBuilding, values);
  return fillTemplate(summary.meta, {
    ...values,
    tables: pluralTemplate(summary.tables, pack.table_count),
    time: formatClock(pack.built_at, zone),
  });
}

export function thresholdText(kpi: PackKpi, words: ComplianceWords): string {
  const value = formatFigure(kpi.threshold, kpi.kpi.unit, DIGITS);
  const template =
    kpi.kpi.better === "higher" ? words.kpis.atLeast : words.kpis.atMost;
  return fillTemplate(template, { value });
}

export const resultText = (value: number | null, unit: string) =>
  value === null ? null : formatFigure(value, unit, DIGITS);

export function gapText(gap: number | null, words: ComplianceWords) {
  if (gap === null) return null;
  const value = formatNumber(Math.abs(gap), DIGITS);
  const { kpis } = words;
  return {
    shown: fillTemplate(gap < 0 ? kpis.gapBelow : kpis.gapAbove, { value }),
    spoken: fillTemplate(gap < 0 ? kpis.gapBelowSpoken : kpis.gapAboveSpoken, {
      value,
    }),
  };
}
// How G3 shows a pack (G3 §8): the state and KPI pills, the period and meta line, thresholds, results and gaps with one decimal.
