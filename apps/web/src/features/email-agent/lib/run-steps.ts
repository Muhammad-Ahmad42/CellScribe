import type { Email } from "../schemas/email-schema";
import type { AgentRunStep } from "../schemas/agent-run-schema";
import { type LineContext, stepLine } from "./run-step-lines";
import type { RunWords } from "./run-words";
import { plainLine, type TimedLine, timedLine } from "./timed-line";

export interface StepView {
  key: AgentRunStep["key"];
  name: string;
  look: "done" | "current" | "waiting" | "failed" | "stopped";
  stateWord: string;
  state: TimedLine;
  line: string | null;
  at: string | null;
}

const LOOKS = {
  waiting: "waiting",
  running: "current",
  done: "done",
  failed: "failed",
  not_run: "waiting",
  stopped: "stopped",
} as const satisfies Record<AgentRunStep["state"], StepView["look"]>;

function stateLine(step: AgentRunStep, words: RunWords): TimedLine {
  const s = words.steps;
  const at = step.finished_at ?? step.started_at;
  switch (step.state) {
    case "waiting":
      return plainLine(s.waiting);
    case "not_run":
      return plainLine(s.not_run);
    case "running": {
      const template = step.key === "approval" ? s.approvalWaiting : s.running;
      return timedLine(template, step.started_at ?? "");
    }
    case "done":
      return timedLine(s.done, at ?? "");
    case "failed":
      return timedLine(s.failed, at ?? "");
    case "stopped":
      return timedLine(s.stopped, at ?? "");
  }
}

export function stepViews(
  steps: readonly AgentRunStep[],
  ctx: LineContext,
): StepView[] {
  return steps.map((step) => {
    const state = stateLine(step, ctx.words);
    return {
      key: step.key,
      name: ctx.words.steps.names[step.key],
      look: LOOKS[step.state],
      stateWord: state.text,
      state,
      line: stepLine(step, ctx),
      at: step.finished_at ?? step.started_at,
    };
  });
}

export function heldSteps(email: Email, reason: string): AgentRunStep[] {
  const at = email.hold?.at ?? email.received_at;
  return [
    {
      key: "received",
      state: "done",
      started_at: email.received_at,
      finished_at: email.received_at,
      line_params: {},
    },
    {
      key: "gating",
      state: "failed",
      started_at: email.received_at,
      finished_at: at,
      line_params: { reason },
    },
  ];
}
// F3's Timeline as view models (F3 §8): each step's name, look, state word with its time and second line, and the held email's two steps.
