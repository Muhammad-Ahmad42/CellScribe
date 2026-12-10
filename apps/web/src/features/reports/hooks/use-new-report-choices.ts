"use client";

import { type ReadView, useRead } from "@/lib/reads";

import type {
  GroupPage,
  KpiPage,
  RecipientListPage,
} from "../schemas/choices-schema";
import {
  groupsSource,
  kpisSource,
  listsSource,
} from "../store/new-report-store";

export interface NewReportChoices {
  groups: ReadView<GroupPage>;
  kpis: ReadView<KpiPage>;
  lists: ReadView<RecipientListPage>;
}

export function useNewReportChoices(
  workspaceId: string,
  listsAllowed: boolean,
): NewReportChoices {
  return {
    groups: useRead(groupsSource(workspaceId)),
    kpis: useRead(kpisSource(workspaceId)),
    lists: useRead(listsSource(workspaceId), listsAllowed),
  };
}
// O10's three choice reads (O10 §6): the lists only when the person may read them, each with its own status and retry.
