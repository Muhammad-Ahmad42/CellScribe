"use client";

import { useState } from "react";

import type { WorklistRow } from "../lib/worklist-page-types";

export function useWorklistSelection(
  rows: readonly WorklistRow[],
  key: string,
) {
  const [held, setHeld] = useState<{ key: string; ids: readonly string[] }>({
    key,
    ids: [],
  });
  const ids = held.key === key ? held.ids : [];
  const set = (next: readonly string[]) => setHeld({ key, ids: next });
  const onPage = rows.filter((row) => ids.includes(row.id));
  const all = rows.length > 0 && onPage.length === rows.length;
  return {
    ids,
    rows: onPage,
    count: onPage.length,
    all,
    mixed: onPage.length > 0 && !all,
    has: (id: string) => ids.includes(id),
    toggle: (id: string) =>
      set(ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id]),
    togglePage: () => set(all ? [] : rows.map((row) => row.id)),
    keep: (next: readonly string[]) => set(next),
    clear: () => set([]),
  };
}

export type WorklistSelection = ReturnType<typeof useWorklistSelection>;
// D2's selection (D2 §7): the selected rows of the page, the header's all and mixed states, cleared when the page, day or filters change.
