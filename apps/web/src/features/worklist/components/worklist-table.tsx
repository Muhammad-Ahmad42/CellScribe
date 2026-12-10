"use client";

import type { KeyboardEvent } from "react";

import { Table } from "@/components/ui/table";
import { formatDayWithYear } from "@/lib/format";

import type { WorklistQueryView } from "../hooks/use-worklist-query";
import type { WorklistSelection } from "../hooks/use-worklist-selection";
import { fillWords } from "../lib/format-figures";
import type {
  WorklistPage,
  WorklistRow as Row,
} from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { nextSort } from "../lib/worklist-sort";
import type { Density } from "../store/worklist-view-store";
import { WorklistCard } from "./worklist-card";
import { WorklistHead } from "./worklist-head";
import { WorklistRow } from "./worklist-row";

export type WorklistTableProps = {
  workspaceId: string;
  page: WorklistPage;
  rows: readonly Row[];
  query: WorklistQueryView;
  selection: WorklistSelection;
  density: Density;
  me: string | null;
  words: WorklistPageWords;
  keys: {
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
    tabIndexOf: (id: string) => number;
    onRowFocus: (id: string) => void;
  };
  onPreview: (row: Row) => void;
  onEpisode: (episodeId: string) => void;
};

export function WorklistTable(props: WorklistTableProps) {
  const { page, rows, query, selection, words, keys } = props;
  const day = formatDayWithYear(page.day);
  const rowProps = (row: Row) => ({
    ...props,
    row,
    selected: selection.has(row.id),
    tabIndex: keys.tabIndexOf(row.id),
    onToggle: () => selection.toggle(row.id),
    onFocus: () => keys.onRowFocus(row.id),
  });
  return (
    <>
      <Table
        framed={false}
        stickyHead
        density={props.density}
        minWidth="issues-table"
        className="@container max-tablet:hidden [&_td]:px-2 [&_th]:px-2"
        caption={fillWords(words.own.caption, { day })}
        onKeyDown={keys.onKeyDown}
        head={
          <WorklistHead
            sort={query.query.sort}
            all={selection.all}
            mixed={selection.mixed}
            words={words}
            onSort={(column) =>
              query.setSort(nextSort(query.query.sort, column))
            }
            onTogglePage={selection.togglePage}
          />
        }
      >
        {rows.map((row) => (
          <WorklistRow key={row.id} {...rowProps(row)} />
        ))}
      </Table>
      <ul aria-label={words.own.cardsLabel} className="tablet:hidden">
        {rows.map((row) => (
          <WorklistCard key={row.id} {...rowProps(row)} />
        ))}
      </ul>
    </>
  );
}
// D2's list (D2 §4, §10): the table with its caption, head and rows from 768, the same rows as cards below, switched in CSS.
