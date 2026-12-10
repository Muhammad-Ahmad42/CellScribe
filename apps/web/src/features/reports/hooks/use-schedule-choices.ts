"use client";

import { useRead } from "@/lib/reads";
import { useCan } from "@/lib/session";

import { kpisSource } from "../store/new-report-store";
import {
  scheduleGroupsSource,
  scheduleListsSource,
  scheduleSourcesSource,
} from "../store/schedules-store";

export function useScheduleChoices(workspaceId: string, withSources: boolean) {
  const canLists = useCan("recipient_lists.read");
  return {
    groups: useRead(scheduleGroupsSource(workspaceId)),
    kpis: useRead(kpisSource(workspaceId)),
    lists: useRead(scheduleListsSource(workspaceId)),
    sources: useRead(scheduleSourcesSource(workspaceId), withSources),
    canLists,
  };
}

export type ScheduleChoices = ReturnType<typeof useScheduleChoices>;
// J12's form choices (J12 §6): the groups, O10's KPI catalogue, the approved internal lists, and the sources a schedule waits for.
