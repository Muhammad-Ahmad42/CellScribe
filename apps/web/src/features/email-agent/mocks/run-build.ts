import type { AgentRun } from "../schemas/agent-run-schema";
import type { EmailListItem } from "../schemas/emails-schema";
import type { Reply } from "../schemas/reply-schema";
import { draftOf } from "./run-drafts";
import { entriesOf, RERUNNABLE, type RunKind, stateOf } from "./run-forms";
import { attemptRunId } from "./run-ids";
import { approvalOf, deliveryOf, detailOf, ruleOf } from "./run-outcome";
import { paramsOf } from "./run-params";
import {
  budgetsOf,
  fieldsOf,
  type Reach,
  toolsOf,
  VERSIONS,
} from "./run-parts";
import { planSteps, type StepKey } from "./run-steps-plan";

export const ANALYSIS_ID = "019a8c3a-4e65-7f76-b087-c19daebfc005";
const SECOND = 1000;
const iso = (ms: number) => new Date(ms).toISOString();

export interface RunInput {
  item: EmailListItem;
  reply: Reply | null;
  kind: RunKind;
  attempt: number;
  startedAt: string;
  endsAt: string;
  openKey: StepKey;
  rerun: { allowed: boolean; withheld: AgentRun["withheld_actions"] };
}

const REACH: Readonly<Partial<Record<RunKind, Reach>>> = {
  processing: "partial",
  analysisWait: "none",
  attention: "none",
  asked: "none",
  limit: "partial",
};

const DRAFTS: readonly RunKind[] = [
  "own",
  "approved",
  "waiting",
  "sending",
  "deliveryFailed",
  "rejected",
  "expired",
];

const OPEN_KINDS: readonly RunKind[] = [
  "processing",
  "analysisWait",
  "waiting",
  "sending",
];

function times({ kind, reply, startedAt, endsAt }: RunInput) {
  const start = Date.parse(startedAt);
  const approval = reply?.approval;
  const requested = approval?.requested_at ?? iso(start + 25 * 60 * SECOND);
  if (kind === "processing" || kind === "analysisWait") {
    return { boundary: iso(start + 70 * SECOND), finish: null };
  }
  if (kind === "waiting") return { boundary: requested, finish: null };
  if (kind === "rejected" || kind === "expired") {
    return { boundary: requested, finish: approval?.decided_at ?? endsAt };
  }
  if (kind === "sending") {
    return { boundary: approval?.decided_at ?? endsAt, finish: null };
  }
  return { boundary: endsAt, finish: endsAt };
}

function draftFor(input: RunInput, at: string): AgentRun["draft"] {
  const { item, reply, kind } = input;
  if (reply) {
    const extras = { data_used: null, not_checked: [], not_enough_data: [] };
    return { ...reply.draft, reply_id: reply.id, kind: reply.kind, ...extras };
  }
  return DRAFTS.includes(kind)
    ? draftOf(
        item,
        iso(Date.parse(at) - 60 * SECOND),
        `019f${item.id.slice(4)}`,
      )
    : null;
}

function steps(input: RunInput, parts: Parts): AgentRun["steps"] {
  const { item, kind } = input;
  const { tools, fields, rule, approval, delivery, draft, budgets } = parts;
  const check = draft?.number_check ?? { matched: 0, total: 0 };
  const analysed = item.email_type === "kpi_report";
  const filled = Object.values(fields ?? {}).filter((each) =>
    Array.isArray(each) ? each.length : each,
  );
  const ctx = {
    item,
    tools: tools.length,
    fields: filled.length,
    rule: rule ?? "",
    recipients: delivery.to.map(({ label }) => label).join(", "),
    attempts: delivery.attempts,
    figures: { matched: check.matched, total: check.total },
    approver: approval?.approver_label ?? null,
    decidedBy: approval?.decided_by?.name ?? null,
    reason: approval?.reason_label ?? null,
    analysis: analysed ? "Daily load · 17 Nov" : null,
    traceId: "trace-4f2a91",
  };
  const entries = entriesOf(kind, input.openKey, approval !== null);
  const { boundary, finish } = parts.time;
  const params = (key: StepKey) => paramsOf(key, ctx, budgets);
  return planSteps(entries, {
    start: input.startedAt,
    boundary,
    finish,
    params,
  });
}

type Parts = ReturnType<typeof partsOf>;

function partsOf(input: RunInput) {
  const { item, reply, kind } = input;
  const type = item.email_type;
  const reach = REACH[kind] ?? "all";
  const tools = toolsOf(type, reach);
  const time = times(input);
  return {
    tools,
    time,
    fields: fieldsOf(type, kind !== "asked"),
    budgets: budgetsOf(tools.length, reach, kind === "limit"),
    approval: approvalOf(kind, reply, item, time.boundary),
    delivery: deliveryOf(kind, reply, item, input.endsAt),
    rule: ruleOf(kind, reply),
    draft: draftFor(input, time.boundary),
  };
}

function analysisOf(input: RunInput): AgentRun["analysis_run"] {
  const type = input.item.email_type;
  if (type !== "kpi_report" && type !== "analysis_request") return null;
  const running = input.kind === "analysisWait";
  const state = running ? "running" : "done";
  return { id: ANALYSIS_ID, kind: "daily", day: "2026-11-17", state };
}

function headOf(input: RunInput) {
  const { item, reply, kind, attempt, endsAt } = input;
  const waits: AgentRun["waiting_on"] = kind === "analysisWait" ? "jobs" : null;
  return {
    id: attemptRunId(item.id, attempt),
    email_id: item.id,
    attempt,
    state: stateOf(kind, input.openKey),
    waiting_on: kind === "waiting" ? ("approval" as const) : waits,
    ...detailOf(kind, input.openKey, endsAt, reply, item),
    autonomy: kind === "observe" ? ("observe" as const) : ("advise" as const),
    classification: {
      email_type: item.email_type,
      confidence: item.confidence,
      floor_pct: 70,
    },
  };
}

export function runOf(input: RunInput): AgentRun {
  const { kind, startedAt, endsAt } = input;
  const parts = partsOf(input);
  const again = RERUNNABLE.includes(kind);
  return {
    ...headOf(input),
    fields: parts.fields,
    tool_calls: parts.tools,
    draft: parts.draft,
    release: parts.rule
      ? { rule_label: parts.rule, approval: parts.approval }
      : null,
    delivery: parts.delivery,
    steps: steps(input, parts),
    analysis_run: analysisOf(input),
    budgets: parts.budgets,
    versions: VERSIONS,
    started_at: startedAt,
    finished_at: OPEN_KINDS.includes(kind) ? null : endsAt,
    partial: null,
    allowed_actions: again && input.rerun.allowed ? ["rerun"] : [],
    withheld_actions: again ? input.rerun.withheld : [],
  };
}
// Mock only: assembles one run attempt of an email from its row, its reply and its form, as getAgentRun composes it (F3 §6).
