"use client";

import { useState } from "react";

import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { JobsWords } from "../lib/jobs-words";
import type { QueueJob } from "../schemas/job-schema";

type Held = {
  key: string;
  states: ReadonlyMap<string, QueueJob["state"]>;
  message: string;
};

const statesOf = (items: readonly QueueJob[]) =>
  new Map(items.map(({ id, state }) => [id, state] as const));

function changeLine(
  items: readonly QueueJob[],
  before: Held["states"],
  words: JobsWords,
): string | null {
  const moved = items.find(
    ({ id, state }) => before.has(id) && before.get(id) !== state,
  );
  if (!moved) return null;
  const state = words.pills[moved.state].toLocaleLowerCase();
  return fillTemplate(words.announce, { label: moved.label, state });
}

export function useJobsAnnouncement(
  items: readonly QueueJob[] | null,
  key: string,
  words: JobsWords,
): string {
  const [held, setHeld] = useState<Held | null>(null);
  if (!items) return held?.message ?? "";
  const states = statesOf(items);
  if (!held) {
    setHeld({ key, states, message: "" });
    return "";
  }
  if (held.key !== key) {
    const message = pluralTemplate(words.foot.showing, items.length);
    setHeld({ key, states, message });
    return message;
  }
  const line = changeLine(items, held.states, words);
  if (line === null) {
    if (states.size !== held.states.size) setHeld({ ...held, states });
    return held.message;
  }
  setHeld({ key, states, message: line });
  return line;
}
// F4's one polite line (F4 §12): the count after a filter change, a job's new state once, and nothing on the first load.
