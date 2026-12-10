import type { EmailIssue } from "../components/email-issue-list.tsx";
import { utcOffset } from "./format.ts";
import { fill, messages } from "./messages.ts";
import { formatDay, formatMonth, formatNumber, formatRange, joinWords, ordinal } from "./report-format.ts";
import type { ReportIssue, ScheduledReportEmailProps as Props } from "./scheduled-report-types.ts";

const copy = messages.scheduledReport;
const n = formatNumber;

function periodText(props: Props, withYear: boolean): string {
  const { period } = props.report;
  if (props.kind === "daily") return formatDay(period.from, withYear);
  if (props.kind === "monthly") return formatMonth(period.from);
  return formatRange(period, withYear);
}

function periodPhrase(props: Props): string {
  const period = periodText(props, false);
  if (props.kind === "daily") return fill(copy.periodOn, { period });
  if (props.kind === "monthly") return fill(copy.periodIn, { period });
  return fill(copy.periodFrom, { period });
}

function issueCount(count: number): string {
  return count === 1 ? copy.issueCountOne : fill(copy.issueCount, { count: n(count) });
}

export function formatsText(props: Props): string {
  return joinWords(props.attachments.formats.map((format) => copy[format]));
}

function summary(props: Props): string {
  const { counts, health } = props;
  const files = props.attachments.overLimit ? copy.tooLarge : fill(copy.attached, { formats: formatsText(props) });
  if (counts.issues === 0) {
    const cells = health.cells === null ? copy.allCells : fill(copy.allCellsCount, { count: n(health.cells.expected) });
    return `${fill(copy.summaryNone, { period: periodPhrase(props), cells })} ${files}`;
  }
  const parts = (["critical", "major", "minor"] as const).filter((key) => counts[key] > 0);
  const breakdown = joinWords(parts.map((key) => fill(copy[`${key}Part`], { count: n(counts[key]) })));
  return `${fill(copy.summary, { issues: issueCount(counts.issues), period: periodPhrase(props), breakdown })} ${files}`;
}

function partialText(props: Props): string | undefined {
  const { partial } = props;
  if (partial === null) return undefined;
  if (partial.kind === "files") return fill(copy.partialFiles, { loaded: partial.loaded, expected: partial.expected });
  return fill(copy.partialDays, { partial: partial.partial, days: partial.days });
}

function preheader(props: Props): string {
  const { counts, health } = props;
  const values = { issues: issueCount(counts.issues), critical: n(counts.critical), score: health.score, formats: formatsText(props) };
  const partial = partialText(props);
  if (partial !== undefined) return fill(copy.preheaderPartial, { ...values, partial });
  if (counts.issues === 0) return fill(copy.preheaderNone, values);
  if (props.attachments.overLimit) return fill(copy.preheaderTooLarge, values);
  return fill(counts.critical > 0 ? copy.preheader : copy.preheaderNoCritical, values);
}

function notice(props: Props): string | undefined {
  const { partial } = props;
  if (partial === null) return undefined;
  if (partial.kind === "files") return fill(copy.noticeFiles, { loaded: partial.loaded, expected: partial.expected, day: periodText(props, false) });
  return fill(copy.noticeDays, { partial: partial.partial, days: partial.days });
}

function issueRow(issue: ReportIssue): EmailIssue {
  const unit = (value: number): string => (issue.unit === "%" ? `${n(value)}%` : `${n(value)} ${issue.unit}`);
  const impact = { impact: n(issue.impactCount), unit: issue.impactUnit };
  const cause = issue.likelyCause;
  return {
    id: `${issue.rank}-${issue.cellName}`,
    title: fill(copy.issueTitle, { cell: issue.cellName, severity: copy.severity[issue.severity] }),
    detail: fill(copy.issueDetail, { kpi: issue.kpiName, value: unit(issue.value), normal: unit(issue.normal) }),
    meta: cause === null ? fill(copy.issueNoCause, impact) : fill(copy.issueCause, { ...impact, cause: cause.name, word: cause.confidenceWord, pct: cause.confidencePct }),
  };
}

function showingLine(props: Props): string | undefined {
  const shown = props.topIssues.length;
  if (shown === 0 || shown >= props.counts.issues) return undefined;
  return fill(copy.showing, { shown, total: n(props.counts.issues) });
}

function scheduleLine(props: Props): string {
  const { schedule } = props;
  if (schedule === null) return fill(copy.onDemand, { period: periodText(props, true) });
  const values = { name: schedule.name, time: schedule.atLocal };
  if (schedule.cadence === "weekly") return fill(copy.schedule.weekly, { ...values, weekday: schedule.weekday });
  if (schedule.cadence === "monthly") return fill(copy.schedule.monthly, { ...values, day: ordinal(schedule.monthDay) });
  return fill(copy.schedule.daily, values);
}

export function scheduledReportCopy(props: Props) {
  const { workspace } = props;
  const partial = props.partial === null ? "" : copy.partialSuffix;
  return {
    subject: `${fill(copy.subject, { title: props.report.title, workspace: workspace.name })}${partial}`,
    preheader: preheader(props),
    heading: fill(copy.heading[props.kind], { period: periodText(props, true) }),
    summary: summary(props),
    notice: notice(props),
    issues: props.topIssues.slice(0, 5).map(issueRow),
    showing: showingLine(props),
    zoneLine: fill(messages.frame.timesIn, { zone: workspace.timeZone, offset: utcOffset(props.builtAt, workspace.timeZone) }),
    schedule: scheduleLine(props),
    why: fill(copy.why, { list: props.list.name, workspace: workspace.name }),
    scope: fill(messages.frame.workspaceLine, { name: workspace.name }),
    notMember: fill(copy.notMember, { workspace: workspace.name }),
  };
}
// Builds the scheduled report email's copy from its props: subject, preheader, heading, summary, notice, issue rows and lines.
