import {
  fillTemplate,
  formatClock,
  formatInstantDay,
  pluralTemplate,
  type ZoneClock,
} from "@/lib/format";

import type { RunStep } from "../schemas/run-parts-schema";
import type { ProgressWords } from "./progress-words";

export type TimelineState = "done" | "current" | "waiting" | "failed";

export type StepView = {
  key: RunStep["key"];
  name: string;
  tone: TimelineState;
  word: string;
  line: string;
  loaded: string | null;
  figure: { text: string; health: boolean } | null;
  warnings: { code: string; text: string; notEnough: boolean }[];
  failure: { code: string; text: string; loadId: string | null } | null;
};

const TONES: Record<RunStep["state"], TimelineState> = {
  waiting: "waiting",
  running: "current",
  done: "done",
  failed: "failed",
  not_run: "waiting",
};

const WORD: Record<RunStep["state"], keyof ProgressWords["stepState"]> = {
  waiting: "waiting",
  running: "running",
  done: "done",
  failed: "failed",
  not_run: "notRun",
};

export function durationOf(from: string, to: string, words: ProgressWords) {
  const total = Math.max(
    0,
    Math.round((Date.parse(to) - Date.parse(from)) / 1000),
  );
  const seconds = total % 60;
  const minutes = Math.floor(total / 60) % 60;
  const hours = Math.floor(total / 3600);
  const { duration } = words;
  if (hours > 0) return fillTemplate(duration.hours, { hours, minutes });
  if (minutes > 0) return fillTemplate(duration.minutes, { minutes, seconds });
  return fillTemplate(duration.seconds, { seconds });
}

function lineOf(step: RunStep, clock: ZoneClock, words: ProgressWords) {
  const { stepState } = words;
  const at = (value: string | null) =>
    value ? formatClock(value, clock.zone) : "";
  if (step.state === "running") {
    return fillTemplate(stepState.running, { time: at(step.started_at) });
  }
  if (step.state === "failed") {
    const time = at(step.finished_at ?? step.started_at);
    return fillTemplate(stepState.failed, { time });
  }
  if (step.state !== "done") return stepState[WORD[step.state]];
  const time = at(step.finished_at);
  if (!step.started_at || !step.finished_at || step.done_by_load) {
    return fillTemplate(stepState.doneNoTime, { time });
  }
  const duration = durationOf(step.started_at, step.finished_at, words);
  return fillTemplate(stepState.done, { time, duration });
}

function loadedOf(step: RunStep, clock: ZoneClock, words: ProgressWords) {
  if (!step.done_by_load || !step.finished_at) return null;
  const date = formatInstantDay(step.finished_at, clock.zone);
  const time = formatClock(step.finished_at, clock.zone);
  return fillTemplate(words.stepState.loaded, { date, time });
}

function figureOf(step: RunStep, words: ProgressWords) {
  const { figure } = step;
  if (!figure || step.state !== "done") return null;
  if (step.key === "check_data_health") {
    const text = fillTemplate(words.figures.health, { score: figure.value });
    return { text, health: true };
  }
  if (step.key !== "check_numbers" || figure.of === null) return null;
  const text = fillTemplate(words.figures.numbers, {
    passed: figure.value,
    total: figure.of,
  });
  return { text, health: false };
}

function warningsOf(step: RunStep, words: ProgressWords) {
  return step.warnings.map(({ code, count }) => {
    const template = words.warnings[code];
    const text =
      typeof template === "string"
        ? fillTemplate(template, { count })
        : pluralTemplate(template, count);
    return { code, text, notEnough: code === "baseline_days" };
  });
}

function wordOf(step: RunStep, words: ProgressWords) {
  const [word = ""] = words.stepState[WORD[step.state]].split(" ·");
  return word;
}

function failureOf(step: RunStep, words: ProgressWords) {
  const { reason } = step;
  if (step.state !== "failed" || !reason) return null;
  const { failure } = words;
  const values = {
    file: reason.file_name ?? "",
    count: reason.rows_rejected ?? 0,
    attempts: reason.attempts ?? 0,
    traceId: reason.trace_id ?? "",
  };
  const unreadable =
    reason.rows_rejected === null
      ? failure.file_unreadable_plain
      : failure.file_unreadable;
  const template = {
    file_unreadable: unreadable,
    attempts_exhausted: failure.attempts_exhausted,
    unexpected: failure.unexpected,
  }[reason.code];
  return {
    code: reason.code,
    text: fillTemplate(template, values),
    loadId: reason.load_id,
  };
}

export function stepView(
  step: RunStep,
  clock: ZoneClock,
  words: ProgressWords,
): StepView {
  return {
    key: step.key,
    name: words.steps[step.key],
    tone: TONES[step.state],
    word: wordOf(step, words),
    line: lineOf(step, clock, words),
    loaded: loadedOf(step, clock, words),
    figure: figureOf(step, words),
    warnings: step.state === "done" ? warningsOf(step, words) : [],
    failure: failureOf(step, words),
  };
}
// One step as E5 draws it (E5 §8): its name, timeline form, state line with times in the zone, figure, warnings and failure.
