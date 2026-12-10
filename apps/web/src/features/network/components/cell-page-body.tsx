"use client";

import { useState } from "react";

import type { PartErrorWords } from "@/components/feedback/access-words";

import { useCellPageQuery } from "../hooks/use-cell-page-query";
import { useCellPageTabs } from "../hooks/use-cell-page-tabs";
import type { CellDetail } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageHeader } from "./cell-page-header";
import { CellPageStale } from "./cell-page-stale";
import { CellPageTabs } from "./cell-page-tabs";

type CellPageBodyProps = {
  workspaceId: string;
  cell: CellDetail;
  zone: string;
  words: CellPageWords;
  access: PartErrorWords;
};

export function CellPageBody(props: CellPageBodyProps) {
  const { workspaceId, cell, zone, words, access } = props;
  const query = useCellPageQuery();
  const { tabs, tab } = useCellPageTabs(workspaceId, query.tab);
  const [announcement, announce] = useState("");
  return (
    <>
      <CellPageHeader workspaceId={workspaceId} cell={cell} words={words} />
      {cell.stale ? (
        <CellPageStale
          workspaceId={workspaceId}
          stale={cell.stale}
          zone={zone}
          words={words.stale}
        />
      ) : null}
      <CellPageTabs
        {...{ workspaceId, cell, tabs, tab, query, zone, words, access }}
        announce={announce}
      />
      <p role="status" className="sr-only">
        {announcement}
      </p>
    </>
  );
}
// D5's body (D5 §4): the header, the stale banner when it applies, the tabs with their panels, and the page's one live region.
