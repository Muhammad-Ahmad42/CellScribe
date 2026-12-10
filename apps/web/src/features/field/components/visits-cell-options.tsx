"use client";

import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";

import type { VisitsFormWords } from "../lib/visits-form-words";
import type { CellMatch } from "../schemas/visits-schema";

type VisitsCellOptionsProps = {
  listId: string;
  options: readonly CellMatch[];
  active: number;
  status: "idle" | "searching" | "ready" | "error";
  query: string;
  words: VisitsFormWords;
  onChoose: (cell: CellMatch) => void;
  onRetry: () => void;
};

export const optionId = (listId: string, index: number) => `${listId}-${index}`;

const PANEL =
  "absolute inset-x-0 top-full z-(--z-overlay) mt-1 flex max-h-60 flex-col overflow-y-auto rounded-md border border-border bg-panel p-1 shadow-(--shadow-overlay)";

export function VisitsCellOptions(props: VisitsCellOptionsProps) {
  const { listId, options, active, status, query, words } = props;
  const { cells } = words;
  if (status === "searching") {
    return (
      <div id={listId} className={PANEL}>
        <span role="status" className="px-3 py-2 text-meta text-text-muted">
          {cells.searching}
        </span>
      </div>
    );
  }
  if (status === "error") {
    return (
      <div id={listId} className={PANEL}>
        <span role="alert" className="px-3 py-2 text-meta text-critical">
          {cells.failed}
        </span>
        <Button
          kind="tertiary"
          size="sm"
          onMouseDown={(e) => e.preventDefault()}
          onClick={props.onRetry}
        >
          {cells.retry}
        </Button>
      </div>
    );
  }
  if (!options.length) {
    return (
      <div id={listId} className={PANEL}>
        <span role="status" className="px-3 py-2 text-meta text-text-muted">
          {fillTemplate(cells.none, { query })}
        </span>
      </div>
    );
  }
  return (
    <ul id={listId} role="listbox" aria-label={cells.list} className={PANEL}>
      {options.map((cell, index) => (
        <li
          key={cell.id}
          id={optionId(listId, index)}
          role="option"
          aria-selected={index === active}
          className="cursor-pointer rounded-sm px-3 py-2 aria-selected:bg-primary-soft"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => props.onChoose(cell)}
        >
          {cell.name}
        </li>
      ))}
    </ul>
  );
}
// The CellPicker's list (K13 §5): searching, no match, a failed search with Retry, or the matching cells as options.
