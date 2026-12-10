import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { AgentRun, AgentRunStep } from "../schemas/agent-run-schema";
import type { RunWords } from "./run-words";

export interface LineContext {
  run: AgentRun | null;
  words: RunWords;
  you: boolean;
}

const text = (params: AgentRunStep["line_params"], name: string) =>
  String(params[name] ?? "");
const count = (params: AgentRunStep["line_params"], name = "count") =>
  Number(params[name] ?? 0);

function approvalLine(step: AgentRunStep, { run, words, you }: LineContext) {
  const lines = words.steps.lines;
  const p = step.line_params;
  const decision = run?.release?.approval;
  if (step.state === "running") {
    const template = decision?.waiting_for_you
      ? lines.approvalYou
      : lines.approvalOthers;
    return fillTemplate(template, {
      approver: text(p, "approver"),
      rule: text(p, "rule"),
    });
  }
  if (step.state === "stopped") {
    if (decision?.status === "expired") return lines.expired;
    const template = you ? lines.rejectedYou : lines.rejected;
    return fillTemplate(template, {
      name: text(p, "name"),
      reason: text(p, "reason"),
    });
  }
  const template = you ? lines.approvedYou : lines.approved;
  return fillTemplate(template, { name: text(p, "name") });
}

function classifyLine(step: AgentRunStep, words: RunWords) {
  const p = step.line_params;
  const low = count(p, "pct") < count(p, "floor");
  const type = words.emailTypes[text(p, "type")] ?? "";
  const template = low
    ? words.steps.lines.classifyingLow
    : words.steps.lines.classifying;
  return fillTemplate(template, {
    type,
    word: text(p, "word"),
    pct: count(p, "pct"),
    floor: count(p, "floor"),
  });
}

function checkLine(step: AgentRunStep, { run, words }: LineContext) {
  const p = step.line_params;
  const lines = words.steps.lines;
  if (step.state === "failed") {
    return pluralTemplate(words.steps.held, count(p));
  }
  if (run?.draft?.fallback) return lines.checkingFallback;
  return fillTemplate(lines.checking, {
    matched: count(p, "matched"),
    total: count(p, "total"),
  });
}

function toolsLine(step: AgentRunStep, { words }: LineContext) {
  const p = step.line_params;
  if (step.state === "running") {
    const analysis = text(p, "analysis");
    return analysis
      ? fillTemplate(words.steps.lines.waitingFor, { analysis })
      : null;
  }
  return pluralTemplate(words.steps.tools, count(p));
}

function sendLine(step: AgentRunStep, { words }: LineContext) {
  const p = step.line_params;
  const lines = words.steps.lines;
  if (step.state === "running") return lines.sendingNow;
  if (step.state === "failed") {
    return fillTemplate(lines.sendFailed, { attempts: count(p, "attempts") });
  }
  return fillTemplate(lines.sent, { recipients: text(p, "recipients") });
}

function failedLine(step: AgentRunStep, { words }: LineContext) {
  const traceId = text(step.line_params, "trace_id");
  const attempts = count(step.line_params, "attempts");
  return attempts
    ? fillTemplate(words.steps.attempts, { attempts, traceId })
    : fillTemplate(words.steps.went, { traceId });
}

function doneLine(step: AgentRunStep, ctx: LineContext): string | null {
  const { words } = ctx;
  const lines = words.steps.lines;
  const p = step.line_params;
  const forms = words.steps;
  switch (step.key) {
    case "received":
      return lines.received;
    case "gating":
      return lines.gating;
    case "released":
      return fillTemplate(lines.released, { name: text(p, "name") });
    case "classifying":
      return classifyLine(step, words);
    case "extracting":
      return pluralTemplate(forms.extracting, count(p));
    case "planning":
      return pluralTemplate(forms.planning, count(p), {
        limit: count(p, "limit"),
      });
    case "running_tools":
      return toolsLine(step, ctx);
    case "checking":
      return checkLine(step, ctx);
    case "releasing":
    case "handing_over":
      return fillTemplate(lines.rule, { rule: text(p, "rule") });
    case "approval":
      return approvalLine(step, ctx);
    case "asking":
      return lines.asking;
    case "sending":
      return sendLine(step, ctx);
    case "drafting":
      return null;
    default:
      return lines.closed;
  }
}

export function stepLine(step: AgentRunStep, ctx: LineContext): string | null {
  const { state, key } = step;
  if (state === "waiting" || state === "not_run") return null;
  if (key === "gating" && state === "failed") {
    const reason = text(step.line_params, "reason");
    return fillTemplate(ctx.words.steps.lines.gatingFailed, {
      reason: reason.charAt(0).toLowerCase() + reason.slice(1),
    });
  }
  const own = ["checking", "sending", "approval", "running_tools"].includes(
    key,
  );
  if (state === "failed" && !own) return failedLine(step, ctx);
  return state === "running" && !own ? null : doneLine(step, ctx);
}
// The second line of each step in F3's Timeline (F3 §8), by its key and state; null where the step says nothing more.
