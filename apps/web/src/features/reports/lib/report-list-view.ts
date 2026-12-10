import { fillTemplate, pluralTemplate, type ZoneClock } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { Report } from "../schemas/report-schema";
import { periodText, scopeText } from "./report-list-labels";
import { type StateView, stateView } from "./report-list-state";
import type { ReportListWords } from "./report-list-words";

export type HealthView = { text: string | null; name: string; reason: string };

export type RowView = {
  id: string;
  href: string;
  title: string;
  sub: string;
  period: string;
  scope: { text: string; tip: string | null };
  health: HealthView;
  partial: { text: string; tip: string } | null;
  changed: string | null;
  state: StateView;
};

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

function healthOf(item: Report, words: ReportListWords): HealthView {
  const { health } = words;
  const score = item.health_score;
  if (score !== null) {
    const text = fillTemplate(health.value, { score });
    return { text, name: "", reason: "" };
  }
  const reason =
    item.health_reason === "not_built" ? health.notBuilt : health.notScoredYet;
  const column = words.columns.health;
  const name = fillTemplate(words.dashName, { column, reason: lower(reason) });
  return { text: null, name, reason };
}

function partialOf(item: Report, words: ReportListWords): RowView["partial"] {
  const { partial } = item;
  if (!partial) return null;
  const { partial: text } = words;
  if ("files_loaded" in partial) {
    const { files_loaded: loaded, files_expected: expected } = partial;
    return {
      text: fillTemplate(text.files, { loaded, expected }),
      tip: pluralTemplate(text.filesTip, expected - loaded),
    };
  }
  const { days_partial: count, days } = partial;
  return {
    text: fillTemplate(text.days, { partial: count, days }),
    tip: text.daysTip,
  };
}

function subOf(item: Report, words: ReportListWords): string {
  const kind = words.kinds[item.kind];
  const list = item.recipient_list?.name;
  return list
    ? fillTemplate(words.sub.to, { kind, list })
    : fillTemplate(words.sub.none, { kind });
}

export function rowOf(
  item: Report,
  workspaceId: string,
  clock: ZoneClock,
  words: ReportListWords,
): RowView {
  const reportId = item.id;
  return {
    id: reportId,
    href: hrefFor("reports.preview", { workspaceId, reportId }),
    title: item.title,
    sub: subOf(item, words),
    period: periodText(item.period, clock, words),
    scope: scopeText(item.scope, words),
    health: healthOf(item, words),
    partial: partialOf(item, words),
    changed: item.data_changed_after_sending ? words.changed : null,
    state: stateView(item, clock, words),
  };
}
// One report's row for G1 (G1 §4, §8): title, kind and recipients, period, scope, health or a dash with its reason, the marks and the pill.
