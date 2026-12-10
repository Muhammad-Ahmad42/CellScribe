import type { AgentRunStep } from "../schemas/agent-run-schema";

export type StepKey = AgentRunStep["key"];
export type StepState = AgentRunStep["state"];
export type StepEntry = readonly [StepKey, StepState];

const WEIGHT: Readonly<Record<StepKey, number>> = {
  received: 1,
  gating: 2,
  released: 1,
  classifying: 4,
  extracting: 4,
  planning: 3,
  running_tools: 150,
  drafting: 20,
  checking: 8,
  releasing: 1,
  approval: 60,
  asking: 3,
  handing_over: 2,
  sending: 6,
  closed: 0,
};

const iso = (ms: number) => new Date(ms).toISOString();

export interface StepTimes {
  start: string;
  boundary: string;
  finish: string | null;
  params?: (key: StepKey) => AgentRunStep["line_params"];
}

function span(entries: readonly StepEntry[], times: StepTimes) {
  const start = Date.parse(times.start);
  const done = entries.filter(([, state]) => state === "done");
  const open = entries.findIndex(([, state]) => state !== "done");
  const lead = open < 0 ? done : entries.slice(0, open);
  const total = lead.reduce((sum, [key]) => sum + WEIGHT[key], 0) || 1;
  const unit = (Date.parse(times.boundary) - start) / total;
  return { start, unit, open };
}

export function planSteps(
  entries: readonly StepEntry[],
  times: StepTimes,
): AgentRunStep[] {
  const { start, unit, open } = span(entries, times);
  const boundary = Date.parse(times.boundary);
  const finish = times.finish ? Date.parse(times.finish) : boundary;
  let cursor = start;
  return entries.map(([key, state], index) => {
    const line_params = times.params?.(key) ?? {};
    const lead = open < 0 || index < open;
    if (lead && state === "done") {
      const from = cursor;
      cursor += WEIGHT[key] * unit;
      return step(key, state, iso(from), iso(cursor), line_params);
    }
    if (state === "waiting" || state === "not_run") {
      return step(key, state, null, null, line_params);
    }
    const end = state === "running" ? null : iso(finish);
    if (state === "done") {
      return step(key, state, iso(finish), iso(finish), line_params);
    }
    return step(key, state, iso(boundary), end, line_params);
  });
}

const step = (
  key: StepKey,
  state: StepState,
  started_at: string | null,
  finished_at: string | null,
  line_params: AgentRunStep["line_params"],
): AgentRunStep => ({ key, state, started_at, finished_at, line_params });
// Mock only: lays a run's steps on the clock, the finished ones scaled across the start and the boundary, the open one starting at it.
