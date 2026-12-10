"use client";

import type { ReactNode } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { Tabs } from "@/components/ui/tabs";

import type { CellPageQueryState } from "../hooks/use-cell-page-query";
import {
  CELL_TABS,
  type CellDetail,
  type CellTab,
} from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageCapacity } from "./cell-page-capacity";
import { CellPageChanges } from "./cell-page-changes";
import { CellPageIssues } from "./cell-page-issues";
import { CellPageKpiCard } from "./cell-page-kpi-card";
import { CellPageNeighbours } from "./cell-page-neighbours";
import { CellPageOverview } from "./cell-page-overview";

type CellPageTabsProps = {
  workspaceId: string;
  cell: CellDetail;
  tabs: readonly CellTab[];
  tab: CellTab;
  query: CellPageQueryState;
  zone: string;
  words: CellPageWords;
  access: PartErrorWords;
  announce: (line: string) => void;
};

function panelOf(tab: CellTab, props: CellPageTabsProps): ReactNode {
  const { workspaceId, cell, query, zone, words, access, announce } = props;
  const shared = { workspaceId, cell, words };
  if (tab === "overview") {
    return (
      <CellPageOverview {...shared} onOpenAll={() => query.setTab("issues")} />
    );
  }
  if (tab === "kpis")
    return <CellPageKpiCard {...shared} {...{ query, access, announce }} />;
  if (tab === "issues")
    return <CellPageIssues {...shared} {...{ access, announce }} />;
  if (tab === "neighbours")
    return <CellPageNeighbours {...shared} access={access} />;
  if (tab === "changes") {
    return (
      <CellPageChanges {...shared} {...{ query, zone, access, announce }} />
    );
  }
  return <CellPageCapacity {...shared} access={access} />;
}

const isTab = (value: string): value is CellTab =>
  CELL_TABS.some((tab) => tab === value);

export function CellPageTabs(props: CellPageTabsProps) {
  const { tabs, tab, query, words } = props;
  return (
    <Tabs
      label={words.tabsLabel}
      value={tab}
      onValueChange={(value) => (isTab(value) ? query.setTab(value) : null)}
      className="flex flex-col gap-page-region"
      listClassName="overflow-x-auto overflow-y-hidden"
      items={tabs.map((each) => ({
        value: each,
        label: words.tabs[each],
        content: each === tab ? panelOf(each, props) : null,
      }))}
    />
  );
}
// D5's tabs (D5 §4, §12): the tabs the role may see, named "Cell sections", each panel loading its data the first time it opens.
