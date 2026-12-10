"use client";

import { useCallback, useState } from "react";

import { jobFailure } from "../lib/job-failure-toast";
import type { JobsWords } from "../lib/jobs-words";
import { fillTemplate } from "@/lib/format";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { retryJob } from "../store/jobs-retry";
import type { JobListStore } from "../store/jobs-store";

export type LabelPlace = "row" | "card";

const PLACES: readonly LabelPlace[] = ["row", "card"];

export const jobLabelId = (id: string, place: LabelPlace = "row") =>
  `job-${place}-label-${id}`;

type Target = { id: string; label: string };

type Source = {
  workspaceId: string;
  list: JobListStore;
  words: JobsWords;
  refresh: () => void;
};

function focusLabel(id: string) {
  const labels = PLACES.flatMap((place) => {
    const label = document.getElementById(jobLabelId(id, place));
    return label ? [label] : [];
  });
  const shown = labels.find((label) => label.getClientRects().length > 0);
  (shown ?? labels[0])?.focus();
}

const focusLater = (id: string) => requestAnimationFrame(() => focusLabel(id));

export function useJobRetry(source: Source) {
  const { workspaceId, list, words, refresh } = source;
  const { show } = useToast();
  const session = useSessionActions();
  const [pending, setPending] = useState<readonly string[]>([]);
  const retry = useCallback(
    async function perform(job: Target): Promise<void> {
      setPending((held) => [...held, job.id]);
      const outcome = await retryJob(list, workspaceId, job.id);
      setPending((held) => held.filter((id) => id !== job.id));
      if (outcome.ok) {
        const message = fillTemplate(words.toasts.queued, { label: job.label });
        show({ tone: "status", message });
        refresh();
        focusLater(job.id);
        return;
      }
      const failure = jobFailure(
        words.toasts,
        job.label,
        outcome.error,
        () => void perform(job),
      );
      show(failure.toast);
      if (failure.reread) refresh();
      if (failure.session) void session.refresh();
    },
    [list, workspaceId, words.toasts, show, refresh, session],
  );
  return { pending, retry };
}
// F4's retry (F4 §7): one press, one key; success is a toast and the row's label takes focus; each failure is the toast its status names.
