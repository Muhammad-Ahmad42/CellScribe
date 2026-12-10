"use client";

import type { KeyboardEvent } from "react";
import { useState } from "react";

import type { WorklistRow } from "../lib/worklist-page-types";

export type RowKeyActions = {
  onSelect: (row: WorklistRow) => void;
  onPreview: (row: WorklistRow) => void;
  onOpen: (row: WorklistRow) => void;
  onMove: (row: WorklistRow) => void;
};

const MOVES: Record<string, (at: number, last: number) => number> = {
  j: (at, last) => Math.min(at + 1, last),
  ArrowDown: (at, last) => Math.min(at + 1, last),
  k: (at) => Math.max(at - 1, 0),
  ArrowUp: (at) => Math.max(at - 1, 0),
  Home: () => 0,
  End: (_, last) => last,
};

const typing = (target: EventTarget) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

function rowElement(id: string) {
  return document.querySelector<HTMLElement>(
    `[data-row-id="${CSS.escape(id)}"]`,
  );
}

export function useWorklistKeys(
  rows: readonly WorklistRow[],
  actions: RowKeyActions,
) {
  const [focused, setFocused] = useState<string | null>(null);
  const current = rows.find((row) => row.id === focused) ?? rows[0];
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (typing(event.target) || event.altKey || event.ctrlKey || event.metaKey)
      return;
    const at = rows.findIndex((row) => row.id === current?.id);
    const move = MOVES[event.key];
    if (move) {
      const next = rows[move(Math.max(at, 0), rows.length - 1)];
      if (!next) return;
      event.preventDefault();
      setFocused(next.id);
      rowElement(next.id)?.focus();
      return actions.onMove(next);
    }
    const onRow =
      event.target instanceof HTMLElement && event.target.dataset.rowId;
    if (!onRow || !current) return;
    const act = {
      " ": actions.onSelect,
      Enter: actions.onPreview,
      o: actions.onOpen,
    }[event.key];
    if (!act) return;
    event.preventDefault();
    act(current);
  };
  return {
    onKeyDown,
    tabIndexOf: (id: string) => (id === current?.id ? 0 : -1),
    onRowFocus: (id: string) => setFocused(id),
  };
}
// D2's keys (D2 §12): j, k, arrows, Home and End move a roving focus; Space selects, Enter previews, o opens; none while typing.
