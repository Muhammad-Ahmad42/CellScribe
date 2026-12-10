"use client";

import { useQueryStates } from "nuqs";
import { useCallback } from "react";

import { useConfirmLeave, useUnsavedState } from "@/lib/unsaved";

import {
  AGENT_SETTINGS_QUERY,
  type AgentSettingsTab,
  agentTabOf,
} from "../lib/agent-settings-query";

export function useAgentSettingsTab() {
  const [query, setQuery] = useQueryStates(AGENT_SETTINGS_QUERY, {
    history: "replace",
  });
  const dirty = useUnsavedState((state) => state.dirty.size > 0);
  const confirmLeave = useConfirmLeave();
  const tab: AgentSettingsTab = agentTabOf(query.tab);
  const chooseTab = useCallback(
    async (value: string) => {
      const next = agentTabOf(value);
      if (next === tab) return;
      if (dirty && !(await confirmLeave("leave"))) return;
      void setQuery({ tab: next === "agent" ? null : next });
    },
    [confirmLeave, dirty, setQuery, tab],
  );
  return { tab, chooseTab };
}
// J10's tab read from and written to the address (J10 §7), replacing the history entry, behind the unsaved-changes guard.
