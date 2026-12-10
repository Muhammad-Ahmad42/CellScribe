import type {
  AuditDetailRow,
  AuditEntry,
  AuditEventDetail,
} from "../schemas/audit-schema";
import { actors, hashOf } from "./audit-hashes";

const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_DAYS = 90;

type Extra = Partial<AuditEventDetail>;

const rows = (...pairs: [string, string, AuditDetailRow["format"]][]) =>
  pairs.map(([label, value, format]) => ({ label, value, format }));

const modelCall: Extra = {
  detail_rows: rows(
    ["Figures checked", "12 of 12", "text"],
    ["Tokens", "1840", "number"],
  ),
  versions: {
    rules: "rules-2026.11.2",
    model: "Gemini Flash-Lite",
    prompt: "note-3",
    tool_schemas: null,
  },
  hashes: {
    input_file: null,
    email: null,
    prompt: hashOf(7001),
    output: hashOf(7002),
  },
  text: {
    prompt:
      "Write a short note on NR_0412_2. PSCell change success 51.5% against a normal of 74.5%. Use only the facts given.",
    output:
      "PSCell change success on NR_0412_2 fell to 51.5%, under its normal 74.5%. The likely cause is transport. <b>Check the backhaul</b> first.",
    kept_until: "2027-02-16",
    removed_at: null,
    retention_days: RETENTION_DAYS,
  },
};

const inputFile: Extra = {
  detail_rows: rows(
    ["File", "KPI_NR_17Nov.xlsx", "text"],
    ["Rows", "11520", "number"],
    ["Received", "2026-11-18T03:12:03.111Z", "time"],
    ["Source", "Watched mailbox", "text"],
  ),
  hashes: {
    input_file: hashOf(7101),
    email: hashOf(7102),
    prompt: null,
    output: null,
  },
};

const supportGrant: Extra = {
  detail_rows: rows(
    ["Access", "Read-only", "text"],
    ["Until", "2026-11-19T05:10:00Z", "time"],
    ["Reason", "Check the PSCell counters on 0412", "text"],
  ),
  org_ref: true,
};

const supportRead: Extra = {
  detail_rows: rows(
    ["Grant", "Daniel Reyes · until 19 Nov 2026", "text"],
    ["Request", "GET /issues?cell=<b>NR_0412_2</b>", "code"],
  ),
};

export function removedText(at: string): AuditEventDetail["text"] {
  const removed = Date.parse(at) + RETENTION_DAYS * DAY_MS;
  return {
    prompt: null,
    output: null,
    kept_until: null,
    removed_at: new Date(removed).toISOString(),
    retention_days: RETENTION_DAYS,
  };
}

const SPECIAL: Readonly<Record<number, Extra>> = {
  48213: inputFile,
  48228: modelCall,
  48232: supportGrant,
  48234: supportRead,
};

function textOf(entry: AuditEntry, extra: Extra) {
  if (extra.text) return extra.text;
  if (entry.kind !== "prompt_and_output") return null;
  const old = Date.parse(entry.at) < Date.parse("2026-08-20T00:00:00Z");
  return old ? removedText(entry.at) : null;
}

export function auditDetailOf(entry: AuditEntry): AuditEventDetail {
  const seq = entry.seq ?? 0;
  const extra = SPECIAL[seq] ?? {};
  return structuredClone({
    seq,
    at: entry.at,
    actor: entry.actor ?? actors.system,
    label: entry.label,
    kind: entry.kind ?? "step",
    target: entry.target ?? null,
    detail_rows: extra.detail_rows ?? [],
    versions: extra.versions ?? null,
    hashes: extra.hashes ?? null,
    text: textOf(entry, extra),
    prev_hash: hashOf(seq - 1),
    hash: hashOf(seq),
    org_ref: extra.org_ref ?? false,
  });
}

export const auditDetailFixtures = {
  modelCall,
  inputFile,
  supportGrant,
  supportRead,
};
// Mock only: one event in full (J14 §6): the model call, input file, support grant and read, removed text, and every event's chain hashes.
