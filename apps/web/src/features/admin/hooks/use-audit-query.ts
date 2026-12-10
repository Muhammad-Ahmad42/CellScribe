"use client";

import { useQueryStates } from "nuqs";
import { useCallback, useMemo } from "react";

import { isWho } from "../lib/audit-kinds";
import {
  AUDIT_EVENT_QUERY,
  AUDIT_QUERY,
  auditFiltersOf,
  oneActorOf,
  whoOf,
} from "../lib/audit-query";
import type { AuditKind } from "../schemas/audit-schema";
import { AUDIT_PAGE_SIZE } from "../store/audit-store";

const CLEARED = { actor: null, kind: null, since: null, until: null };

export function useAuditQuery() {
  const [query, setQuery] = useQueryStates(AUDIT_QUERY, { history: "replace" });
  const [opened, setOpened] = useQueryStates(AUDIT_EVENT_QUERY, {
    history: "push",
  });
  const { actor, kind, since, until } = query;
  const filters = useMemo(
    () => auditFiltersOf({ actor, kind, since, until }, AUDIT_PAGE_SIZE),
    [actor, kind, since, until],
  );
  const set = useCallback(
    (next: Partial<typeof query>) => void setQuery(next),
    [setQuery],
  );
  const showOnly = (value: string) => {
    void setOpened({ event: null });
    set({ actor: value });
  };
  return {
    filters,
    view: { kind, since, until, who: whoOf(actor), only: oneActorOf(actor) },
    filtered: Boolean(actor || kind || since || until),
    event: opened.event,
    chooseKind: (value: AuditKind | null) => set({ kind: value }),
    chooseWho: (value: string) =>
      set({ actor: isWho(value) && value !== "anyone" ? value : null }),
    chooseSince: (value: string) => set({ since: value || null }),
    chooseUntil: (value: string) => set({ until: value || null }),
    removeOnly: () => set({ actor: null }),
    clear: () => set(CLEARED),
    showOnly,
    open: (seq: number) => void setOpened({ event: seq }),
    close: () => void setOpened({ event: null }),
  };
}

export type AuditQueryView = ReturnType<typeof useAuditQuery>;
// J14's filters and opened event in the address (J14 §1, §7): set, cleared and narrowed to one actor; the event pushed so Back closes it.
