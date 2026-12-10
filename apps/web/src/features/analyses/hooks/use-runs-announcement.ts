"use client";

import { useState } from "react";

import { fillTemplate, pluralTemplate } from "@/lib/format";

import { isRunning } from "../lib/run-state-look";
import { runLabel } from "../lib/run-label";
import type { RunsWords } from "../lib/runs-words";
import type { RunListItem } from "../schemas/run-list-schema";

type Held = { key: string; running: ReadonlySet<string>; message: string };

function runningIds(items: readonly RunListItem[]): ReadonlySet<string> {
  return new Set(
    items.filter(({ state }) => isRunning(state)).map(({ id }) => id),
  );
}

function endedLine(
  items: readonly RunListItem[],
  before: ReadonlySet<string>,
  words: RunsWords,
): string | null {
  const ended = items.find(
    ({ id, state }) => before.has(id) && !isRunning(state),
  );
  if (!ended) return null;
  const word = words.pills[ended.state === "done" ? "done" : "failed"];
  const state = ended.state === "cancelled" ? words.pills.cancelled : word;
  return fillTemplate(words.ended, {
    label: runLabel(ended, words.labels),
    state: state.toLocaleLowerCase(),
  });
}

export function useRunsAnnouncement(
  items: readonly RunListItem[] | null,
  key: string,
  words: RunsWords,
): string {
  const [held, setHeld] = useState<Held | null>(null);
  if (!items) return held?.message ?? "";
  const running = runningIds(items);
  if (!held) {
    setHeld({ key, running, message: "" });
    return "";
  }
  if (held.key !== key) {
    const message = pluralTemplate(words.foot.showing, items.length);
    setHeld({ key, running, message });
    return message;
  }
  const line = endedLine(items, held.running, words);
  const changed = running.size !== held.running.size || line !== null;
  if (!changed) return held.message;
  const message = line ?? held.message;
  setHeld({ key, running, message });
  return message;
}
// E1's one polite line (E1 §12): the count after a filter change, a run's end once, and nothing on the first load.
