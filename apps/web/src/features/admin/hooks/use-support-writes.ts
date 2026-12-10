"use client";

import { useState } from "react";

import type { AppError } from "@/lib/errors";
import { useSessionActions } from "@/lib/session";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import type { ServiceHealthWords } from "../lib/service-health-words";
import {
  type SupportFailure,
  supportFailure,
  type SupportWrite,
} from "../lib/support-grants-write-flow";
import type { SupportAccess } from "../schemas/support-grants-schema";
import type { SupportAccessView } from "./use-support-access";

export type SupportJob = {
  id: string;
  action: SupportWrite;
  name: string;
  run: () => Promise<WriteOutcome<SupportAccess>>;
  success: () => string;
  after?: () => void;
};

export type JobResult =
  { ok: true } | { ok: false; failure: SupportFailure; error: AppError };

export function useSupportWrites(
  view: SupportAccessView,
  words: ServiceHealthWords,
) {
  const { show } = useToast();
  const { refresh } = useSessionActions();
  const [busy, setBusy] = useState<readonly string[]>([]);
  const perform = async (job: SupportJob): Promise<JobResult> => {
    setBusy((held) => [...held, job.id]);
    const outcome = await job.run();
    setBusy((held) => held.filter((id) => id !== job.id));
    if (outcome.ok) {
      await view.store.getState().refresh();
      show({ tone: "status", message: job.success() });
      job.after?.();
      return { ok: true };
    }
    const failure = supportFailure(job.action, outcome.error, words, job.name);
    if (failure.message) {
      const onAct = () => void perform(job);
      const retry = { label: words.toasts.retry, onAct };
      const action = failure.next === "retry" ? retry : undefined;
      show({ tone: failure.tone, message: failure.message, action });
    }
    if (failure.next === "refreshAccess") void refresh();
    if (failure.message) void view.store.getState().refresh();
    return { ok: false, failure, error: outcome.error };
  };
  return { busy, perform };
}

export type SupportWrites = ReturnType<typeof useSupportWrites>;
// J21's writes (J21 §7): one request per click with its button busy, the success toast, and each failure's toast; the lists refetch.
