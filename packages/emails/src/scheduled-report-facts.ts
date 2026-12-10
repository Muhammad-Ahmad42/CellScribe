import type { FactRow } from "../components/fact-table.tsx";
import { formatDateTime } from "./format.ts";
import { fill, messages } from "./messages.ts";
import { formatDay, formatNumber as n, formatRange, joinWords } from "./report-format.ts";
import { formatsText } from "./scheduled-report-copy.ts";
import type { ScheduledReportEmailProps as Props } from "./scheduled-report-types.ts";

const copy = messages.scheduledReport;

function covers({ scope }: Props): string {
  const { cells, kpis } = scope;
  let cellText = copy.allCellsScope;
  if (cells !== "all") cellText = "groups" in cells ? joinWords(cells.groups) : fill(copy.cellsScope, { count: n(cells.count) });
  const kpiText = kpis === "all" ? copy.allKpis : fill(copy.kpisScope, { count: kpis });
  return `${cellText} · ${kpiText}`;
}

function health({ health: value, partial }: Props): string {
  const parts = [fill(copy.healthScore, { score: value.score })];
  if (value.cells !== null) parts.push(fill(copy.healthCells, { reported: n(value.cells.reported), expected: n(value.cells.expected) }));
  if (partial?.kind === "files") parts.push(fill(copy.healthFiles, { loaded: partial.loaded, expected: partial.expected }));
  return parts.join(" · ");
}

function episodes({ counts }: Props): string {
  if (counts.episodes === 0) return copy.none;
  return fill(copy.episodesValue, { episodes: n(counts.episodes), cells: n(counts.episodeCells) });
}

function notes({ counts }: Props): string {
  const parts: string[] = [];
  if (counts.approvedNotes > 0) parts.push(fill(copy.approvedNotes, { count: n(counts.approvedNotes) }));
  if (counts.pendingNotes > 0) parts.push(fill(copy.pendingNotes, { count: n(counts.pendingNotes) }));
  return parts.length === 0 ? copy.noNotes : parts.join(" · ");
}

function attached(props: Props): string {
  const { attachments } = props;
  if (attachments.overLimit) return copy.notAttached;
  const formats = formatsText(props);
  return attachments.pdfTheme === "dark" && attachments.formats.includes("pdf") ? fill(copy.dark, { formats }) : formats;
}

export function scheduledReportFacts(props: Props): FactRow[] {
  const { period } = props.report;
  const labels = copy.labels;
  return [
    { label: labels.period, value: props.kind === "daily" ? formatDay(period.from, true) : formatRange(period, true) },
    { label: labels.covers, value: covers(props) },
    { label: labels.health, value: health(props) },
    { label: labels.episodes, value: episodes(props) },
    { label: labels.notes, value: notes(props) },
    { label: labels.attached, value: attached(props) },
    { label: labels.built, value: formatDateTime(props.builtAt, props.workspace.timeZone) },
  ];
}
// The scheduled report email's facts: period, scope, data health, episodes, notes, attached files and build time.
