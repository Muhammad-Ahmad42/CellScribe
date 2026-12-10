"use client";

import { useEffect, useMemo } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useLiveEvent } from "@/lib/realtime";
import { useScopedStore, useShallowStore } from "@/lib/store";

import type { ReportFilters } from "../schemas/report-filters";
import {
  createMoreStore,
  createReportListStore,
  reportListKey,
  showMoreReports,
} from "../store/reports-list-store";

export function useReportList(workspaceId: string, filters: ReportFilters) {
  const name = reportListKey(workspaceId, filters);
  const more = useScopedStore(`${name}:more`, () => createMoreStore());
  const list = useScopedStore(name, () =>
    createReportListStore(workspaceId, filters, more),
  );
  useEffect(() => {
    openStore(list);
  }, [list]);
  useLiveEvent(["report.ready", "report.sent", "job.progress", "reset"], () => {
    void list.getState().refresh();
  });
  const resource = useShallowStore(list, (state) => state.resource);
  const moreState = useStore(more);
  const actions = useMemo(
    () => ({
      retry: () => void list.getState().refresh(),
      showMore: () => void showMoreReports(list, more, workspaceId, filters),
    }),
    [list, more, workspaceId, filters],
  );
  return { resource, more: moreState, ...actions };
}
// G1's list of reports for one set of filters: opened once, refreshed on report events, with "Show more reports".
