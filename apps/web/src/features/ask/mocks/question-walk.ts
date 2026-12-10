import { emitMockLiveEvent } from "@/lib/realtime/mocks";

import type { Answer } from "../schemas/question";

export const STEP_MS = 300;
export const SLOW_STEP_MS = 2500;

type Walk = { final: Answer; stage: number; stopAt: number; version: number };

const walks = new Map<string, Walk>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function stepsAt(final: Answer, stage: number): Answer["steps"] {
  return final.steps.map((step, index) => ({
    ...step,
    state: index < stage ? "done" : index === stage ? "current" : "to_do",
  }));
}

function lastTool(final: Answer) {
  return final.steps.reduce(
    (last, step, index) => (step.kind === "tool" ? index : last),
    -1,
  );
}

export function answerAt(final: Answer, stage: number): Answer {
  if (stage >= final.steps.length) return structuredClone(final);
  return {
    ...structuredClone(final),
    status: "running",
    steps: stepsAt(final, stage),
    segments: [],
    facts: stage > lastTool(final) ? structuredClone(final.facts) : [],
    number_check: null,
    data_used: [],
    not_checked: [],
    confidence: null,
    not_enough_data: null,
    facts_only: null,
    citations: [],
    trace_id: null,
  };
}

function publish(id: string, walk: Walk) {
  walk.version += 1;
  emitMockLiveEvent({
    type: "job.progress",
    resource_type: "question",
    resource_id: id,
    version: String(walk.version),
  });
}

function schedule(id: string, walk: Walk, every: number) {
  clearTimeout(timers.get(id));
  if (walk.stage >= walk.stopAt) return;
  const tick = () => {
    walk.stage += 1;
    publish(id, walk);
    schedule(id, walk, every);
  };
  timers.set(id, setTimeout(tick, every));
}

export function startWalk(final: Answer, every: number, stopAt?: number) {
  const walk = {
    final,
    stage: 1,
    stopAt: stopAt ?? final.steps.length,
    version: 0,
  };
  walks.set(final.id, walk);
  schedule(final.id, walk, every);
  return answerAt(final, walk.stage);
}

export function walkedAnswer(id: string): Answer | null {
  const walk = walks.get(id);
  return walk ? answerAt(walk.final, walk.stage) : null;
}

export function resetWalks() {
  for (const timer of timers.values()) clearTimeout(timer);
  timers.clear();
  walks.clear();
}
// Mock only: each asked question walks its real steps on a timer, raising job.progress for it, until its checked answer is done.
