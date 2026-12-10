"use client";

import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";

import {
  KNOWLEDGE_KINDS,
  type KnowledgeFilters,
  type KnowledgeKind,
} from "../schemas/knowledge-schema";

const KNOWLEDGE_QUERY = {
  q: parseAsString,
  kind: parseAsStringLiteral(KNOWLEDGE_KINDS),
};

export function useKnowledgeQuery() {
  const [query, setQuery] = useQueryStates(KNOWLEDGE_QUERY, {
    history: "replace",
  });
  const q = query.q?.trim() ?? "";
  const { kind } = query;
  const filters = useMemo<KnowledgeFilters>(
    () => ({ ...(q ? { q } : {}), ...(kind ? { kind } : {}) }),
    [q, kind],
  );
  const search = useCallback(
    (next: string) => void setQuery({ q: next.trim() || null }),
    [setQuery],
  );
  const chooseKind = useCallback(
    (next: string) => {
      const found = KNOWLEDGE_KINDS.find((each) => each === next) ?? null;
      void setQuery({ kind: found as KnowledgeKind | null });
    },
    [setQuery],
  );
  return { q, kind, filters, search, chooseKind };
}

export type KnowledgeQuery = ReturnType<typeof useKnowledgeQuery>;
// D12's address (D12 §1, §7): ?q= for the search and ?kind= for the kind, both left out when empty.
