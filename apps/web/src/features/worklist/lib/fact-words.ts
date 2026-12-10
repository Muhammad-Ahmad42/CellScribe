import {
  fillTemplate,
  formatClock,
  formatCount,
  formatFigure,
  formatInstantDay,
  formatInstantDayWithYear,
  formatNumber,
} from "@/lib/format";

import type { FigureSourceWords } from "./figure-source-words";
import type { Fact } from "./worklist-types";

type Own = FigureSourceWords;

const MINUTE = 60_000;

export function figureText(fact: Fact, zone: string): string {
  if (fact.alarm) return formatClock(fact.alarm.raised_at, zone);
  if (fact.change) return fact.change.id;
  if (fact.value === null) return "—";
  if (fact.kind === "count") return formatNumber(fact.value);
  return formatFigure(fact.value, fact.unit ?? "");
}

export function headlineText(fact: Fact, own: Own, zone: string): string {
  const shown = figureText(fact, zone);
  const { values } = own;
  if (fact.value === null && !fact.alarm && !fact.change) {
    const reason = fact.missing_reason?.text ?? "";
    return fillTemplate(values.missing, { reason });
  }
  if (fact.alarm) return fillTemplate(values.alarmLog, { value: shown });
  if (fact.change) return fillTemplate(values.register, { value: shown });
  const template = fact.kind === "count" ? values.counted : values.computed;
  return fillTemplate(template, { value: shown });
}

export function periodText(fact: Fact, own: Own, zone: string): string {
  const { from, to, grain } = fact.period;
  const last = Date.parse(to) - (grain === "hour" ? MINUTE : 1);
  const { values } = own;
  if (grain === "hour") {
    return fillTemplate(values.periodHour, {
      day: formatInstantDayWithYear(from, zone),
      from: formatClock(from, zone),
      to: formatClock(last, zone),
    });
  }
  if (grain === "range") {
    return fillTemplate(values.periodRange, {
      from: formatInstantDay(from, zone),
      to: formatInstantDayWithYear(last, zone),
    });
  }
  const day = formatInstantDayWithYear(from, zone);
  return fillTemplate(values.periodDay, { day });
}

export function scopeText(fact: Fact, own: Own): string {
  const { scope } = fact;
  if (scope.group) {
    const count = scope.cell_count;
    return fillTemplate(own.values.cellCount, {
      group: scope.group.name,
      count,
    });
  }
  return scope.cells.map((cell) => cell.name).join(", ");
}

export function formulaText(fact: Fact, own: Own): string | null {
  const { kpi } = fact;
  if (!kpi) return null;
  const { formula } = own;
  const name = kpi.name;
  if (kpi.code === "availability") return formula.availability;
  const counters = kpi.numerator_label && kpi.denominator_label;
  if (kpi.agg === "ratio" && counters) {
    return fillTemplate(formula.ratio, {
      kpi: name,
      numerator: kpi.numerator_label ?? "",
      denominator: kpi.denominator_label ?? "",
    });
  }
  if (kpi.agg === "ratio") {
    const weight = kpi.weight_kpi_name ?? "";
    return fillTemplate(formula.weighted, { kpi: name, weight });
  }
  const template = {
    sum: formula.sum,
    mean: formula.mean,
    max: formula.peak,
    min: formula.lowest,
  }[kpi.agg];
  return fillTemplate(template, { kpi: name });
}

export function calculationText(fact: Fact): string | null {
  const { calculation } = fact;
  if (!calculation || fact.value === null) return null;
  const terms = calculation.terms.map((term) => formatCount(term.value));
  const result = formatFigure(calculation.result, fact.unit ?? "");
  return `${terms.join(" ÷ ")} = ${result}`;
}

export function coverageText(fact: Fact, own: Own): string | null {
  const { coverage } = fact;
  if (!coverage) return null;
  const { hours, of, outage_hours: outage } = coverage;
  const template = outage ? own.values.coverageOutage : own.values.coverage;
  return fillTemplate(template, { hours, of, outage });
}

export function normalText(fact: Fact, own: Own): [string, string] | null {
  const { baseline, kpi } = fact;
  if (!baseline) return null;
  const used = fillTemplate(own.values.normal, {
    used: baseline.days_used,
    window: baseline.window_days,
    end: formatInstantDay(`${baseline.window_end}T12:00:00Z`, "UTC"),
  });
  const unit = kpi?.unit ?? "";
  const range = fillTemplate(own.values.range, {
    low: formatNumber(baseline.p10),
    high: formatNumber(baseline.p90),
    unit,
  });
  return [used, range];
}
// O5's sentences (O5 §4.1): the headline figure, the formula words, the calculation, the period, the scope, the coverage and the normal.
