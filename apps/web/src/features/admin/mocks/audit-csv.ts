import type { AuditEntry } from "../schemas/audit-schema";
import { hashOf } from "./audit-hashes";

const KIND_WORDS: Readonly<Record<string, string>> = {
  input_file: "Input files",
  step: "Steps and tool calls",
  rules_and_models: "Rules and models",
  prompt_and_output: "Prompts and outputs",
  approval: "Approvals",
  admin: "Admin actions",
  support: "Support access",
};

const FORMULA = /^[=+\-@]/;
const QUOTE = String.fromCharCode(34);
const APOSTROPHE = String.fromCharCode(39);
const BREAK = /[,\n\r]/;

function cell(value: string): string {
  const guarded = FORMULA.test(value) ? APOSTROPHE + value : value;
  const quoted = guarded.includes(QUOTE) || BREAK.test(guarded);
  const doubled = guarded.split(QUOTE).join(QUOTE + QUOTE);
  return quoted ? QUOTE + doubled + QUOTE : guarded;
}

function zoned(at: string, zone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(Date.parse(at));
  const part = (type: string) =>
    parts.find((each) => each.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")} ${part("hour")}:${part("minute")}:${part("second")}`;
}

function line(entry: AuditEntry, zone: string): string {
  const seq = entry.seq ?? 0;
  return [
    String(seq),
    new Date(entry.at).toISOString(),
    zoned(entry.at, zone),
    entry.actor?.label ?? "",
    entry.actor?.kind ?? "",
    entry.label,
    KIND_WORDS[entry.kind ?? ""] ?? "",
    entry.target?.label ?? "",
    hashOf(seq - 1),
    hashOf(seq),
  ]
    .map(cell)
    .join(",");
}

export function auditCsvOf(entries: readonly AuditEntry[], zone: string) {
  const head = [
    "Event",
    "Time (UTC, ISO 8601)",
    `Time (${zone})`,
    "Who",
    "Who kind",
    "What",
    "Kind",
    "Target",
    "Previous hash",
    "Hash",
  ]
    .map(cell)
    .join(",");
  return [head, ...entries.map((entry) => line(entry, zone))].join("\r\n");
}
// Mock only: J14's export as the API writes it (J14 §7): ten columns, no detail or prompt text, a formula cell guarded by an apostrophe.
