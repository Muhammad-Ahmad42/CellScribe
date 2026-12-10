"use client";

import { useState } from "react";

import type { AppError } from "@/lib/errors";

import type { Fact, FactRow } from "../lib/worklist-types";
import { fetchMoreRows } from "../store/fact-stores";

type More = { loading: boolean; failed: AppError | null };

export function useFactRows(workspaceId: string, fact: Fact) {
  const first = fact.rows;
  const [joined, setJoined] = useState<FactRow[]>([]);
  const [cursor, setCursor] = useState(first?.next_cursor ?? null);
  const [more, setMore] = useState<More>({ loading: false, failed: null });
  const [added, setAdded] = useState(0);
  const rows = [...(first?.data ?? []), ...joined];
  const loadMore = async () => {
    if (more.loading || !cursor) return;
    setMore({ loading: true, failed: null });
    const outcome = await fetchMoreRows(workspaceId, fact.id, cursor);
    if (!outcome.ok) return setMore({ loading: false, failed: outcome.error });
    setJoined((held) => [...held, ...outcome.page.data]);
    setCursor(outcome.page.next_cursor);
    setAdded(outcome.page.data.length);
    setMore({ loading: false, failed: null });
  };
  const total = first?.total ?? 0;
  return {
    rows,
    total,
    remaining: Math.max(total - rows.length, 0),
    hasMore: cursor !== null,
    added,
    ...more,
    loadMore,
  };
}
// O5's rows (O5 §7): the first page the fact holds, the next pages joined as asked, a failure that keeps the rows shown.
