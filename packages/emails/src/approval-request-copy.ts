import type { FactRow } from "../components/fact-table.tsx";
import { formatDateTime, utcOffset } from "./format.ts";
import { fill, messages } from "./messages.ts";

export type ApprovalItemType =
  | "note"
  | "reply"
  | "complaint_reply"
  | "report"
  | "recipient_list_change"
  | "external_reply"
  | "compliance_pack"
  | "ticket"
  | "change_draft";

export type ApprovalReason = "named" | "role_default" | "workspace_admin";
export type ApprovalFactLabel = Exclude<keyof typeof messages.approvalRequest.labels, "numberCheck" | "whyItWaits" | "waitingSince" | "expires">;
export type ApprovalFact = { label: ApprovalFactLabel; value: string } | { label: "numberCheck" };

export interface NumberCheck {
  matched: number;
  total: number;
  heldBack: number;
}

export interface ApprovalItem {
  id: string;
  type: ApprovalItemType;
  name: string;
  label: string;
  values: Readonly<Record<string, string>>;
  facts: readonly ApprovalFact[];
  check: NumberCheck | null;
  why: string;
  requestedAt: string;
  expiresAt: string | null;
  link: string;
}

export interface ApprovalRequestEmailProps {
  brand: { name: string; hasLogo: boolean };
  workspace: { id: string; name: string; timeZone: string };
  reason: ApprovalReason;
  sentAt: string;
  remindedAt: string | null;
  items: readonly ApprovalItem[];
  approvalsLink: string;
  preferencesLink: string;
}

interface TypeCopy {
  word: string;
  plural: string;
  subject: string;
  heading: string;
  paragraph: string;
  paragraphUnassigned?: string;
  action: string;
  reminderSubject?: string;
  reminderHeading?: string;
}

const copy = messages.approvalRequest;
export const approvalTypeCopy: Readonly<Record<ApprovalItemType, TypeCopy>> = copy.types;

export function timeOnly(iso: string, zone: string): string {
  return formatDateTime(iso, zone).split(" · ")[1] ?? "";
}

export function checkText(check: NumberCheck): string {
  const values = { matched: check.matched, total: check.total, count: check.heldBack };
  if (check.heldBack === 0) return fill(copy.check.matched, values);
  return fill(check.heldBack === 1 ? copy.check.heldBackOne : copy.check.heldBackOther, values);
}

export function itemFacts(item: ApprovalItem, zone: string): FactRow[] {
  const labels = copy.labels;
  const rows: FactRow[] = item.facts.map((fact) =>
    fact.label === "numberCheck" ? { label: labels.numberCheck, value: item.check === null ? "" : checkText(item.check) } : { label: labels[fact.label], value: fact.value },
  );
  rows.push({ label: labels.whyItWaits, value: item.why });
  rows.push({ label: labels.waitingSince, value: formatDateTime(item.requestedAt, zone) });
  if (item.expiresAt !== null) rows.push({ label: labels.expires, value: formatDateTime(item.expiresAt, zone) });
  return rows;
}

export function whyLine(props: ApprovalRequestEmailProps): string {
  const plurals = [...new Set(props.items.map((item) => approvalTypeCopy[item.type].plural))];
  return fill(copy.why[props.reason], { types: plurals.join(copy.typesJoin), workspace: props.workspace.name });
}

export function zoneLine(props: ApprovalRequestEmailProps): string {
  const zone = props.workspace.timeZone;
  return fill(messages.frame.timesIn, { zone, offset: utcOffset(props.sentAt, zone) });
}

function paragraphOf(item: ApprovalItem, typeCopy: TypeCopy): string {
  const values = { name: item.name, ...item.values };
  const unassigned = typeCopy.paragraphUnassigned !== undefined && item.values.agent === undefined;
  return fill(unassigned ? (typeCopy.paragraphUnassigned ?? "") : typeCopy.paragraph, values);
}

function waitedHours(item: ApprovalItem, remindedAt: string): number {
  return Math.round((Date.parse(remindedAt) - Date.parse(item.requestedAt)) / 3_600_000);
}

export function singleCopy(props: ApprovalRequestEmailProps, item: ApprovalItem) {
  const typeCopy = approvalTypeCopy[item.type];
  const zone = props.workspace.timeZone;
  const values = { name: item.name };
  const base = {
    subject: fill(typeCopy.subject, values),
    preheader: fill(copy.preheader, { why: item.why, time: timeOnly(item.requestedAt, zone) }),
    heading: typeCopy.heading,
    paragraph: paragraphOf(item, typeCopy),
  };
  if (props.remindedAt === null) return base;
  const hours = waitedHours(item, props.remindedAt);
  const waited = fill(hours === 1 ? copy.reminder.waitedOne : copy.reminder.waitedOther, { hours });
  return {
    subject: fill(typeCopy.reminderSubject ?? typeCopy.subject, values),
    preheader: fill(copy.reminder.preheader, { hours, why: item.why }),
    heading: typeCopy.reminderHeading ?? typeCopy.heading,
    paragraph: `${waited} ${base.paragraph}`,
  };
}

export function digestCopy(props: ApprovalRequestEmailProps) {
  const count = props.items.length;
  const zone = props.workspace.timeZone;
  const types = new Set(props.items.map((item) => item.type));
  const [onlyType] = [...types];
  const plural = types.size === 1 && onlyType !== undefined ? approvalTypeCopy[onlyType].plural : copy.digest.items;
  const earliest = [...props.items].sort((a, b) => a.requestedAt.localeCompare(b.requestedAt))[0];
  const subject = fill(count === 1 ? copy.digest.subjectOne : copy.digest.subjectOther, { count });
  return {
    subject,
    preheader: fill(copy.digest.preheader, { count, plural, time: earliest === undefined ? "" : timeOnly(earliest.requestedAt, zone) }),
    heading: subject,
    paragraph: copy.digest.decide,
  };
}

export function approvalCopy(props: ApprovalRequestEmailProps) {
  const [first] = props.items;
  if (props.items.length === 1 && first !== undefined) return singleCopy(props, first);
  return digestCopy(props);
}
// M8's words: subject, preheader, heading, paragraph, facts and why line per item type, reminder and digest.
