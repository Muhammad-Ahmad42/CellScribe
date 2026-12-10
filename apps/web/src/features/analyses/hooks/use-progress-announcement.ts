"use client";

import { useState } from "react";

import { fillTemplate } from "@/lib/format";

import { issuesLine } from "../lib/progress-banner";
import type { ProgressWords } from "../lib/progress-words";
import type { Run } from "../schemas/run-schema";

type Held = { id: string; states: string; message: string };

const statesOf = (run: Run) => run.steps.map(({ state }) => state).join(",");

function describe(before: Run["steps"], run: Run, words: ProgressWords) {
  const names = words.steps;
  const finished = run.state === "done";
  const wasDone = new Set(
    before.filter(({ state }) => state === "done").map(({ key }) => key),
  );
  const done = run.steps.filter(
    ({ key, state }) => state === "done" && !wasDone.has(key),
  );
  if (finished && run.summary) {
    const issues = issuesLine(run.summary.issues.all, words);
    return fillTemplate(words.live.finished, { issues });
  }
  const next = run.steps.find(({ state }) => state === "running");
  const last = done.at(-1);
  if (last && next) {
    const values = { step: names[last.key], next: names[next.key] };
    return fillTemplate(words.live.stepDone, values);
  }
  const wasFailed = before.find(({ state }) => state === "failed");
  if (wasFailed && next) {
    return fillTemplate(words.live.retrying, { step: names[wasFailed.key] });
  }
  return null;
}

export function useProgressAnnouncement(
  run: Run | null,
  words: ProgressWords,
): string {
  const [held, setHeld] = useState<{ held: Held; steps: Run["steps"] } | null>(
    null,
  );
  if (!run) return held?.held.message ?? "";
  const states = statesOf(run);
  if (!held || held.held.id !== run.id) {
    setHeld({ held: { id: run.id, states, message: "" }, steps: run.steps });
    return "";
  }
  if (held.held.states === states) return held.held.message;
  const message = describe(held.steps, run, words) ?? held.held.message;
  setHeld({ held: { id: run.id, states, message }, steps: run.steps });
  return message;
}
// E5's one polite line (E5 §12): each step that finishes with the next that runs, a retry, and the end; nothing on the first load.
