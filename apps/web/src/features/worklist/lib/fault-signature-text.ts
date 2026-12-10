import {
  fillTemplate,
  formatClock,
  formatDayWithYear,
  formatInstantDay,
  formatInstantDayWithYear,
  pluralTemplate,
} from "@/lib/format";

import type { FaultSignatureWords } from "./fault-signature-words";
import type { SignaturePage, SignatureRule } from "./fault-signature-types";

type Own = FaultSignatureWords["own"];

export const kpiNames = (rule: SignatureRule) =>
  rule.kpis.map((kpi) => kpi.kpi_name).join(", ");

export const familyOf = (own: Own, rule: SignatureRule) =>
  own.family[rule.family];

export const titleOf = (own: Own, rule: SignatureRule) =>
  fillTemplate(own.panelTitle, {
    family: familyOf(own, rule),
    name: rule.name,
  });

export const lastFiredOf = (rule: SignatureRule) =>
  rule.last_fired_day ? formatDayWithYear(rule.last_fired_day) : null;

export function disclosureOf(own: Own, rule: SignatureRule): string {
  const { fired_cells_today: today } = rule;
  if (today === null) {
    return fillTemplate(own.disclosureMissing, { rule: titleOf(own, rule) });
  }
  return pluralTemplate(own.disclosure, today, { rule: titleOf(own, rule) });
}

export function reasonOf(own: Own, rule: SignatureRule): string {
  return rule.counts_missing?.text ?? own.missingCount;
}

export function countsLine(own: Own, page: SignaturePage, zone: string) {
  return fillTemplate(own.line, {
    day: formatInstantDayWithYear(page.as_of, zone),
    time: formatClock(page.as_of, zone),
    zone,
  });
}

export function staleLine(own: Own, lastFileAt: string, zone: string) {
  return fillTemplate(own.staleLine, {
    day: formatInstantDay(lastFileAt, zone),
    time: formatClock(lastFileAt, zone),
    zone,
  });
}
// D7's words put together (D7 §6, §8, §12): a rule's title and kpis, the disclosure's name, the counts line and the stale line.
