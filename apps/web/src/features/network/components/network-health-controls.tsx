"use client";

import type { ReactNode } from "react";

import type { NetworkHealthScreen } from "../hooks/use-network-health-screen";
import type { NetworkHealthWords } from "../lib/network-health-words";
import type { IgnoredFilterName } from "../schemas/network-health-schema";
import { HealthGroupSelect } from "./health-group-select";
import { HealthViewSwitch } from "./health-view-switch";

export type FiltersSlot = {
  day: string | null;
  ignored: readonly IgnoredFilterName[];
  leading: ReactNode;
};

type NetworkHealthControlsProps = {
  screen: NetworkHealthScreen;
  words: NetworkHealthWords;
  renderFilters: (slot: FiltersSlot) => ReactNode;
};

export function NetworkHealthControls(props: NetworkHealthControlsProps) {
  const { screen, words, renderFilters } = props;
  const { query, groups } = screen;
  const ignored = (screen.marks?.ignored_filters ?? []).filter(
    (name) => name !== "group",
  );
  const leading = (
    <>
      <HealthGroupSelect
        groups={groups}
        value={query.group}
        words={words}
        onChange={query.chooseGroup}
      />
      <HealthViewSwitch
        value={query.view}
        words={words}
        onChange={screen.chooseView}
      />
    </>
  );
  return renderFilters({ day: screen.day, ignored, leading });
}
// D6's controls row (D6 §4): the "Group" select and the "View" switch, then O15's filters, which the route places after them.
