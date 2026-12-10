import type { FactRow } from "../components/fact-table.tsx";
import { formatDate, formatDateTime } from "./format.ts";
import { fill, messages } from "./messages.ts";

export type ServiceAlertAudience = "workspace_admin" | "org_admin" | "field_engineer";

export interface RejectedRow {
  row: number;
  column: string;
  reason: string;
}

export type ServiceAlert =
  | { kind: "report_late"; sourceLabel: string; usualAt: string; alertAfter: string; minutesLate: number; lastArrivedAt: string; mailboxAddress: string }
  | { kind: "data_health_low"; day: string; score: number; threshold: number; scoredAt: string }
  | { kind: "parse_failed"; fileName: string; receivedAt: string; rowsRejected: number; reason: string | null; rejects: readonly RejectedRow[] }
  | { kind: "ai_spend_over"; currency: string; spent: number; budget: number; heldJobs: number; passedAt: string; resetsAt: string }
  | { kind: "licence_expiring"; licensedTo: string; expiresAt: string; daysLeft: number; graceDays: number; readOnlyFrom: string }
  | { kind: "device_silent"; ownerName: string; model: string; os: string; appVersion: string; lastSeenAt: string; silentDays: number };

export interface AlertContext {
  audience: ServiceAlertAudience;
  workspace: string;
  organisation: string;
  zone: string;
}

export interface AlertPart {
  subject: string;
  preheader: string;
  heading: string;
  paragraphs: string[];
  facts: FactRow[];
  rest?: string;
  action: string;
}

const copy = messages.serviceAlert;
const MAX_REJECTS = 5;
const count = (value: number): string => new Intl.NumberFormat("en-GB").format(value);
const money = (currency: string, amount: number): string => `${currency} ${amount.toFixed(2)}`;
const dayOf = (day: string): string => formatDate(`${day}T12:00:00Z`, "UTC");
const short = (dated: string): string => dated.replace(/ \d{4}( ·|$)/, "$1");
const timeOf = (iso: string, zone: string): string => formatDateTime(iso, zone).split(" · ")[1] ?? "";
const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1);

function reportLate(alert: Extract<ServiceAlert, { kind: "report_late" }>, ctx: AlertContext): AlertPart {
  const t = copy.reportLate;
  const values = { workspace: ctx.workspace, source: alert.sourceLabel, usual: alert.usualAt, minutes: alert.minutesLate };
  return {
    subject: fill(t.subject, values),
    preheader: fill(t.preheader, values),
    heading: fill(t.heading, values),
    paragraphs: [fill(t.intro, values), t.next],
    facts: [
      { label: t.sourceLabel, value: alert.sourceLabel },
      { label: t.usualLabel, value: alert.usualAt },
      { label: t.alertAfterLabel, value: alert.alertAfter },
      { label: t.lastFileLabel, value: formatDateTime(alert.lastArrivedAt, ctx.zone) },
      { label: t.mailboxLabel, value: alert.mailboxAddress },
    ],
    action: copy.actions.serviceHealth,
  };
}

function healthLow(alert: Extract<ServiceAlert, { kind: "data_health_low" }>, ctx: AlertContext): AlertPart {
  const t = copy.healthLow;
  const values = { workspace: ctx.workspace, day: short(dayOf(alert.day)), score: alert.score, threshold: alert.threshold };
  return {
    subject: fill(t.subject, values),
    preheader: fill(t.preheader, values),
    heading: fill(t.heading, values),
    paragraphs: [t.intro],
    facts: [
      { label: t.dayLabel, value: dayOf(alert.day) },
      { label: t.healthLabel, value: fill(t.healthValue, values) },
      { label: t.thresholdLabel, value: fill(t.thresholdValue, values) },
      { label: t.checkedLabel, value: formatDateTime(alert.scoredAt, ctx.zone) },
    ],
    action: copy.actions.dataHealth,
  };
}

function parseFailed(alert: Extract<ServiceAlert, { kind: "parse_failed" }>, ctx: AlertContext): AlertPart {
  const t = copy.parseFailed;
  const values = { workspace: ctx.workspace, file: alert.fileName, rows: count(alert.rowsRejected), reason: alert.reason ?? "" };
  const head = [
    { label: t.fileLabel, value: alert.fileName },
    { label: t.receivedLabel, value: formatDateTime(alert.receivedAt, ctx.zone) },
  ];
  const base = { subject: fill(t.subject, values), heading: fill(t.heading, values), action: copy.actions.dataHealth };
  if (alert.reason !== null) {
    const preheader = fill(t.preheaderFile, { ...values, reason: lowerFirst(alert.reason) });
    return { ...base, preheader, paragraphs: [fill(t.introFile, values)], facts: [...head, { label: t.reasonLabel, value: alert.reason }] };
  }
  const shown = alert.rejects.slice(0, MAX_REJECTS);
  const rows = shown.map((reject) => ({ label: fill(t.rowLabel, { row: count(reject.row) }), value: fill(t.rowValue, { column: reject.column, reason: reject.reason }) }));
  const remaining = alert.rowsRejected - shown.length;
  const rest = remaining > 0 ? fill(t.more, { count: count(remaining) }) : undefined;
  const facts = [...head, { label: t.rowsLabel, value: count(alert.rowsRejected) }, ...rows];
  return { ...base, preheader: fill(t.preheaderRows, values), paragraphs: [fill(t.introRows, values)], facts, rest };
}

function spendOver(alert: Extract<ServiceAlert, { kind: "ai_spend_over" }>, ctx: AlertContext): AlertPart {
  const t = copy.spendOver;
  const spent = money(alert.currency, alert.spent);
  const budget = money(alert.currency, alert.budget);
  const values = { workspace: ctx.workspace, spent, budget, resetTime: timeOf(alert.resetsAt, ctx.zone) };
  return {
    subject: fill(t.subject, values),
    preheader: fill(t.preheader, values),
    heading: t.heading,
    paragraphs: [fill(t.intro, values), t.plan],
    facts: [
      { label: t.spentLabel, value: spent },
      { label: t.budgetLabel, value: budget },
      { label: t.heldLabel, value: count(alert.heldJobs) },
      { label: t.passedLabel, value: formatDateTime(alert.passedAt, ctx.zone) },
      { label: t.resetsLabel, value: formatDateTime(alert.resetsAt, ctx.zone) },
    ],
    action: copy.actions.serviceHealth,
  };
}

function licenceExpiring(alert: Extract<ServiceAlert, { kind: "licence_expiring" }>, ctx: AlertContext): AlertPart {
  const t = copy.licenceExpiring;
  const date = formatDate(alert.expiresAt, "UTC");
  const values = { organisation: ctx.organisation, date, days: alert.daysLeft, grace: alert.graceDays };
  return {
    subject: fill(t.subject, values),
    preheader: fill(t.preheader, values),
    heading: fill(t.heading, values),
    paragraphs: [t.intro, fill(t.grace, values)],
    facts: [
      { label: t.licensedLabel, value: alert.licensedTo },
      { label: t.expiresLabel, value: date },
      { label: t.daysLabel, value: count(alert.daysLeft) },
      { label: t.graceLabel, value: fill(t.graceValue, values) },
      { label: t.readOnlyLabel, value: formatDate(alert.readOnlyFrom, "UTC") },
    ],
    action: copy.actions.licence,
  };
}

function deviceSilent(alert: Extract<ServiceAlert, { kind: "device_silent" }>, ctx: AlertContext): AlertPart {
  const d = copy.device;
  const seen = formatDateTime(alert.lastSeenAt, ctx.zone);
  const values = { workspace: ctx.workspace, owner: alert.ownerName, model: alert.model, days: alert.silentDays, seen, shortSeen: short(seen) };
  const phone = { label: d.phoneLabel, value: fill(d.phoneValue, { model: alert.model, os: alert.os, version: alert.appVersion }) };
  const lastSeen = { label: d.lastSeenLabel, value: seen };
  const engineer = ctx.audience === "field_engineer";
  const t = engineer ? copy.deviceSilentEngineer : copy.deviceSilentAdmin;
  return {
    subject: fill(t.subject, values),
    preheader: fill(t.preheader, values),
    heading: fill(t.heading, values),
    paragraphs: [fill(t.intro, values)],
    facts: engineer ? [phone, lastSeen] : [{ label: d.ownerLabel, value: alert.ownerName }, phone, lastSeen],
    action: engineer ? copy.actions.fieldApp : copy.actions.devices,
  };
}

export function alertPart(alert: ServiceAlert, ctx: AlertContext): AlertPart {
  if (alert.kind === "report_late") return reportLate(alert, ctx);
  if (alert.kind === "data_health_low") return healthLow(alert, ctx);
  if (alert.kind === "parse_failed") return parseFailed(alert, ctx);
  if (alert.kind === "ai_spend_over") return spendOver(alert, ctx);
  if (alert.kind === "licence_expiring") return licenceExpiring(alert, ctx);
  return deviceSilent(alert, ctx);
}
// M10 service alert parts: each kind's subject, preheader, heading, paragraphs, facts and action from its copy.
