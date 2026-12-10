"use client";

import type { Capability } from "@/config/capabilities";
import { useCan } from "@/lib/session";

import { chosenTab, visibleTabs } from "../lib/cell-page-tabs";
import type { CellTab } from "../lib/cell-page-types";

export function useCellPageTabs(workspaceId: string, requested: string | null) {
  const scope = { workspaceId };
  const held = new Set<Capability>();
  const checks: [Capability, boolean][] = [
    ["cells.read", useCan("cells.read", scope)],
    ["kpis.read", useCan("kpis.read", scope)],
    ["issues.read", useCan("issues.read", scope)],
    ["forecasts.read", useCan("forecasts.read", scope)],
  ];
  for (const [capability, can] of checks) if (can) held.add(capability);
  const tabs: CellTab[] = visibleTabs(held);
  return { tabs, tab: chosenTab(requested, tabs) };
}
// D5's tabs for the person (D5 §1, F3): the capabilities /v1/me gives, never a role, and the address's tab or Overview.
