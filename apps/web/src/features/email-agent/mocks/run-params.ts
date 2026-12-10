import type { AgentRun, AgentRunStep } from "../schemas/agent-run-schema";
import type { EmailListItem } from "../schemas/emails-schema";
import type { StepKey } from "./run-steps-plan";

type Params = AgentRunStep["line_params"];

export interface ParamContext {
  item: EmailListItem;
  tools: number;
  fields: number;
  rule: string;
  recipients: string;
  attempts: number;
  figures: { matched: number; total: number };
  approver: string | null;
  decidedBy: string | null;
  reason: string | null;
  analysis: string | null;
  traceId: string;
}

const FLOOR = 70;

type Make = (ctx: ParamContext, budgets: AgentRun["budgets"]) => Params;

const MAKERS: Partial<Record<StepKey, Make>> = {
  classifying: ({ item }) => ({
    type: item.email_type,
    word: item.confidence?.word ?? "",
    pct: item.confidence?.pct ?? 0,
    floor: FLOOR,
  }),
  extracting: (ctx) => ({ count: ctx.fields }),
  planning: (ctx, budgets) => ({
    count: ctx.tools,
    limit: budgets.tool_calls.limit,
  }),
  running_tools: (ctx) => ({
    count: ctx.tools,
    analysis: ctx.analysis ?? "",
    trace_id: ctx.traceId,
  }),
  checking: ({ figures }) => ({
    ...figures,
    count: figures.total - figures.matched,
  }),
  releasing: (ctx) => ({ rule: ctx.rule }),
  handing_over: (ctx) => ({ rule: ctx.rule }),
  approval: (ctx) => ({
    approver: ctx.approver ?? "",
    name: ctx.decidedBy ?? "",
    reason: ctx.reason ?? "",
    rule: ctx.rule,
  }),
  sending: (ctx) => ({ recipients: ctx.recipients, attempts: ctx.attempts }),
};

export function paramsOf(
  key: StepKey,
  ctx: ParamContext,
  budgets: AgentRun["budgets"],
): Params {
  return MAKERS[key]?.(ctx, budgets) ?? { trace_id: ctx.traceId };
}
// Mock only: the values each step's second line is filled from (F3 §8), by the step's key.
