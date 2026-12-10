"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";
import { useEffect } from "react";

import { useRead, useZoneClock } from "@/lib/reads";
import { useScopedStore } from "@/lib/store";

import { alertRulesSource, schedulesSource } from "../store/schedules-store";

export const SCHEDULE_TABS = ["schedules", "alert-rules"] as const;
export type ScheduleTab = (typeof SCHEDULE_TABS)[number];

const tabParser = parseAsStringLiteral(SCHEDULE_TABS)
  .withDefault("schedules")
  .withOptions({ history: "replace" });
const fromParser = parseAsStringLiteral(["setup"] as const);

function useRefreshOnFocus(refresh: () => void) {
  useEffect(() => {
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [refresh]);
}

export function useSchedulesPage(workspaceId: string) {
  const [tab, setTab] = useQueryState("tab", tabParser);
  const [from] = useQueryState("from", fromParser);
  const scheduleSource = schedulesSource(workspaceId);
  const ruleSource = alertRulesSource(workspaceId);
  const schedules = useRead(scheduleSource);
  const rules = useRead(ruleSource);
  const scheduleStore = useScopedStore(
    scheduleSource.key,
    scheduleSource.create,
  );
  const ruleStore = useScopedStore(ruleSource.key, ruleSource.create);
  const clock = useZoneClock(workspaceId);
  useRefreshOnFocus(() => {
    void scheduleStore.getState().refresh();
    void ruleStore.getState().refresh();
  });
  return {
    tab,
    setTab: (next: ScheduleTab) => void setTab(next),
    fromSetup: from === "setup",
    schedules,
    rules,
    scheduleStore,
    ruleStore,
    clock,
  };
}
// J12's page reads (J12 §6, §7): the tab and "from" in the address, both lists with their stores, refreshed on focus, and the zone.
