import type { AgentReplyProps, AnalysisReply, KpiReport, TopIssue } from "./agent-reply-types.ts";
import { fill, messages } from "./messages.ts";
import { cleanDraft, draftText, replySubject, threadText, type DraftBlock, type ThreadSignature } from "./thread-text.ts";

export type ReplyLine = { text: string } | { label: string; href: string; after: string };

export type ReplyPiece =
  | { kind: "draft"; blocks: DraftBlock[] }
  | { kind: "heading"; text: string }
  | { kind: "ordered"; items: string[] }
  | { kind: "lines"; lines: ReplyLine[] }
  | { kind: "chart"; contentId: string; alt: string; caption: string };

const copy = messages.agentReply;
const NUMBER = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });
const DAY = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

const num = (value: number): string => NUMBER.format(value);
const withUnit = (value: number, unit: string): string => (unit === "%" ? `${num(value)}%` : `${num(value)} ${unit}`);
const textLines = (texts: readonly string[]): ReplyPiece => ({ kind: "lines", lines: texts.map((text) => ({ text })) });

function plural(forms: { zero: string; one: string; other: string }, count: number): string {
  const form = count === 0 ? forms.zero : count === 1 ? forms.one : forms.other;
  return form.replace("#", num(count));
}

export function agentReplySubject(props: AgentReplyProps): string {
  if (props.kind !== "kpi_report") return replySubject(props.subject);
  const { report } = props;
  const counts = fill(copy.subjectCounts, { subject: props.subject, cells: plural(copy.criticalCells, report.criticalCells), episodes: plural(copy.episodes, report.episodes) });
  return replySubject(report.partial === null ? counts : fill(copy.subjectPartial, { subject: counts }));
}

function issueLine(issue: TopIssue): string {
  const line = fill(copy.issueLine, {
    cell: issue.cell,
    kpi: issue.kpi,
    value: withUnit(issue.value, issue.unit),
    impact: `${num(issue.impactCount)} ${issue.impactUnit}`,
    cause: issue.causeFamily,
    confidence: issue.confidencePct,
    action: issue.actionTitle,
  });
  return issue.noteState === "pending" ? fill(copy.notePending, { line }) : line;
}

function fallbackFacts(report: KpiReport): string[] {
  const issues = report.topIssues.flatMap((issue) =>
    issue.normal === null ? [] : [fill(copy.fallbackIssue, { cell: issue.cell, kpi: issue.kpi, value: withUnit(issue.value, issue.unit), normal: withUnit(issue.normal, issue.unit) })],
  );
  return [copy.fallback, fill(copy.fallbackCriticalCells, { count: num(report.criticalCells) }), fill(copy.fallbackEpisodes, { count: num(report.episodes) }), ...issues];
}

function dataLines(dataUsed: readonly string[], notChecked: readonly string[]): string[] {
  return [fill(copy.dataUsed, { items: dataUsed.join(copy.listJoin) }), fill(copy.notChecked, { items: notChecked.join(copy.listJoin) })];
}

function kpiPieces(report: KpiReport, link: string): ReplyPiece[] {
  const { partial, health } = report;
  const partialLine = partial === null ? [] : [textLines([fill(copy.partialLine, { loaded: partial.filesLoaded, expected: partial.filesExpected, day: DAY.format(new Date(partial.day)) })])];
  const summary: ReplyPiece = report.summary.kind === "draft" ? { kind: "draft", blocks: cleanDraft(report.summary.blocks) } : textLines(fallbackFacts(report));
  const healthTemplate = health.reported < health.expected ? copy.dataHealthMissing : copy.dataHealth;
  const closing: ReplyLine[] = [
    ...[fill(healthTemplate, { reported: num(health.reported), expected: num(health.expected) }), ...dataLines(report.dataUsed, report.notChecked)].map((text) => ({ text })),
    { label: copy.analysisResults, href: link, after: copy.reportAttached },
  ];
  return [
    ...partialLine,
    { kind: "heading", text: copy.summary },
    summary,
    { kind: "heading", text: copy.topIssues },
    { kind: "ordered", items: report.topIssues.map(issueLine) },
    { kind: "lines", lines: closing },
  ];
}

function analysisPieces(analysis: AnalysisReply, link: string): ReplyPiece[] {
  const { chart } = analysis;
  const chartPiece: ReplyPiece[] = chart === null ? [] : [{ kind: "chart", contentId: chart.contentId, alt: chart.description, caption: fill(copy.chart, { description: chart.description }) }];
  return [
    { kind: "heading", text: copy.findings },
    { kind: "draft", blocks: cleanDraft(analysis.findings) },
    textLines([fill(copy.likelyCause, { cause: analysis.likelyCause, confidence: analysis.confidence }), fill(copy.action, { action: analysis.action })]),
    ...chartPiece,
    { kind: "lines", lines: [...dataLines(analysis.dataUsed, analysis.notChecked).map((text) => ({ text })), { label: copy.details, href: link, after: "" }] },
  ];
}

export function agentReplyPieces(props: AgentReplyProps): ReplyPiece[] {
  switch (props.kind) {
    case "kpi_report":
      return kpiPieces(props.report, props.link);
    case "analysis_request":
      return analysisPieces(props.analysis, props.link);
    case "complaint":
      return [{ kind: "draft", blocks: cleanDraft(props.letter) }, { kind: "lines", lines: [{ label: copy.details, href: props.link, after: "" }] }];
    case "external":
      return [{ kind: "draft", blocks: cleanDraft(props.letter) }];
  }
}

export function agentReplySignature(props: AgentReplyProps): ThreadSignature | null {
  if (props.kind === "external") return null;
  return { sentBy: fill(messages.frame.sentByFor, { workspace: props.workspaceName }), why: fill(copy.why[props.why], { list: props.listName ?? "" }) };
}

export function lineText(line: ReplyLine): string {
  return "text" in line ? line.text : [line.label, line.href, line.after].filter((part) => part !== "").join(" ");
}

function pieceText(piece: ReplyPiece): string {
  switch (piece.kind) {
    case "draft":
      return draftText(piece.blocks);
    case "heading":
      return piece.text;
    case "ordered":
      return piece.items.map((item, index) => `${index + 1}. ${item}`).join("\n");
    case "lines":
      return piece.lines.map(lineText).join("\n");
    case "chart":
      return piece.caption;
  }
}

export function agentReplyText(props: AgentReplyProps): string {
  const sections: string[] = [];
  agentReplyPieces(props).forEach((piece, index, pieces) => {
    const text = pieceText(piece);
    if (index > 0 && pieces[index - 1]?.kind === "heading") sections.push(`${sections.pop() ?? ""}\n${text}`);
    else sections.push(text);
  });
  return threadText(sections, agentReplySignature(props));
}
// M6 agent reply copy: the subject with its plurals, the pieces both parts draw from, the signature and the plain-text part.
