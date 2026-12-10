"use client";

import { useRef, useState } from "react";

import type { AppError } from "@/lib/errors";
import { useToast } from "@/lib/toasts";

import type { SetupToastWords } from "../lib/setup-checklist-words";
import { skipFailedToast, skippedToast } from "../lib/skip-toast";
import type { SetupStepKey } from "../schemas/setup-schema";
import { setStepSkipped } from "../store/setup-store";
import { useSetupStore } from "./use-setup";

export interface StepSkip {
  key: SetupStepKey;
  step: string;
  skipped: boolean;
}

const RELOADS = [403, 404, 412, 422];

function usePending() {
  const [pending, setPending] = useState<readonly SetupStepKey[]>([]);
  return {
    pending,
    start: (key: SetupStepKey) => setPending((keys) => [...keys, key]),
    stop: (key: SetupStepKey) =>
      setPending((keys) => keys.filter((each) => each !== key)),
  };
}

export function useSetupSteps(workspaceId: string, words: SetupToastWords) {
  const store = useSetupStore(workspaceId);
  const { show } = useToast();
  const { pending, start, stop } = usePending();
  const [conflict, setConflict] = useState(false);
  const last = useRef<Promise<unknown>>(Promise.resolve());

  const failed = (skip: StepSkip, error: AppError) => {
    const reread = store.getState().resource.error === null;
    if (error.status === 412 && reread) return setConflict(true);
    show(skipFailedToast(skip, error, words, () => void run(skip)));
  };
  const run = async (skip: StepSkip): Promise<void> => {
    setConflict(false);
    start(skip.key);
    const job = last.current.then(async () => {
      const done = await setStepSkipped(
        store,
        workspaceId,
        skip.key,
        skip.skipped,
      );
      const status = done.ok ? 0 : (done.error.status ?? 0);
      if (RELOADS.includes(status)) await store.getState().refresh();
      return done;
    });
    last.current = job;
    const outcome = await job;
    stop(skip.key);
    if (!outcome.ok) return failed(skip, outcome.error);
    const undo = () => void run({ ...skip, skipped: false });
    show(skippedToast(skip, words, undo));
  };
  return { pending, conflict, setSkipped: (skip: StepSkip) => void run(skip) };
}
// Skips a step or puts it back (B5 §7): one request after another, each with the newest version; a 412 reloads first, then says so.
