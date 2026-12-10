import type { Capability } from "@/config/capabilities";

import { CELL_TABS, type CellTab } from "./cell-page-types";

export const TAB_CAPABILITY: Readonly<Record<CellTab, Capability>> = {
  overview: "cells.read",
  kpis: "kpis.read",
  issues: "issues.read",
  neighbours: "cells.read",
  changes: "cells.read",
  capacity: "forecasts.read",
};

export function visibleTabs(held: ReadonlySet<Capability>): CellTab[] {
  return CELL_TABS.filter((tab) => held.has(TAB_CAPABILITY[tab]));
}

export function chosenTab(
  requested: string | null,
  visible: readonly CellTab[],
): CellTab {
  return visible.find((tab) => tab === requested) ?? "overview";
}
// D5's tabs and the capability each needs (D5 §1): a tab the role lacks is hidden, and an address naming it falls back to Overview.
