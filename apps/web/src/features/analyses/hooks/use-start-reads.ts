"use client";

import { type ReadView, useRead } from "@/lib/reads";

import type {
  GroupPage,
  KpiPage,
  LoadDayPage,
} from "../schemas/start-reads-schema";
import {
  groupsSource,
  kpisSource,
  loadDaysSource,
} from "../store/start-reads-store";

export interface StartReads {
  days: ReadView<LoadDayPage>;
  groups: ReadView<GroupPage>;
  kpis: ReadView<KpiPage>;
}

export function useStartReads(workspaceId: string): StartReads {
  return {
    days: useRead(loadDaysSource(workspaceId)),
    groups: useRead(groupsSource(workspaceId)),
    kpis: useRead(kpisSource(workspaceId)),
  };
}
// E2's three reads, each opened once per page visit: the loaded days, the groups and the KPI catalogue.
