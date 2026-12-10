"use client";

import { useState } from "react";

import { useToast } from "@/lib/toasts";

import { failureLine } from "../lib/failure-line";
import type { IssueWords } from "../lib/issue-words";
import type { IssueNoteRead } from "./use-issue-note";

type TickOptions = {
  words: IssueWords;
  read: IssueNoteRead;
  announce: (line: string) => void;
};

type Pending = Readonly<Record<string, boolean>>;

const without = (pending: Pending, id: string): Pending =>
  Object.fromEntries(Object.entries(pending).filter(([key]) => key !== id));

export function useNoteTicks({ words, read, announce }: TickOptions) {
  const { show } = useToast();
  const [pending, setPending] = useState<Pending>({});
  const actions = read.resource.data?.actions ?? [];
  const selected = (id: string) =>
    pending[id] ?? actions.find((item) => item.id === id)?.selected ?? false;
  const send = async (id: string, on: boolean): Promise<void> => {
    const outcome = await read.tick(id, on);
    if (!outcome.ok && outcome.error.kind === "conflict") await read.refresh();
    setPending((was) => without(was, id));
    if (outcome.ok) return announce(on ? words.own.added : words.own.removed);
    show({
      tone: "alert",
      message: failureLine(words.own.tickFailed, outcome.error, words.states),
      action: { label: words.states.retry, onAct: () => toggle(id, on) },
    });
  };
  const toggle = (id: string, on: boolean) => {
    setPending((was) => ({ ...was, [id]: on }));
    void send(id, on);
  };
  return { selected, toggle };
}
// Ticking suggested actions (D4 §7): the box shows the choice at once; each tick waits its turn on the latest version, or reverts.
