"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { JobFilters } from "../services/jobs-service";
import {
  createJobsSummaryStore,
  jobsSummaryKey,
} from "../store/jobs-summary-store";
import {
  createJobListStore,
  createMoreStore,
  jobListKey,
  showMoreJobs,
} from "../store/jobs-store";

export function useJobs(workspaceId: string, filters: JobFilters) {
  const name = jobListKey(workspaceId, filters);
  const more = useScopedStore(`${name}:more`, () => createMoreStore());
  const list = useScopedStore(name, () =>
    createJobListStore(workspaceId, filters, more),
  );
  const summary = useScopedStore(jobsSummaryKey(workspaceId), () =>
    createJobsSummaryStore(workspaceId),
  );
  useEffect(() => {
    openStore(list);
    openStore(summary);
  }, [list, summary]);
  const refresh = useCallback(() => {
    void list.getState().refresh();
    void summary.getState().refresh();
  }, [list, summary]);
  useLiveEvent(["job.progress", "reset"], refresh);
  const resource = useShallowStore(list, (state) => state.resource);
  const counts = useShallowStore(summary, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retryList: () => void list.getState().refresh(),
      retrySummary: () => void summary.getState().refresh(),
      showMore: () => void showMoreJobs(list, more, workspaceId, filters),
    }),
    [list, summary, more, workspaceId, filters],
  );
  return {
    ...{ list, resource, refresh, summary: counts, more: moreState },
    ...actions,
  };
}
// F4's reads for one state filter: the list and the summary opened together, read again on each job event, and "Show more jobs".
