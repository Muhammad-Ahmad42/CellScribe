"use client";

import { severityValues } from "@cellscribe/contracts";
import { createParser, parseAsStringLiteral, useQueryState } from "nuqs";
import { useState } from "react";

import * as z from "@/lib/zod";

import type { IssuePage, Severity } from "../lib/worklist-types";
import { useRunIssues } from "./use-list-reads";

const severityParser = parseAsStringLiteral(severityValues);

const uuid = z.uuid();

export const groupParser = createParser({
  parse: (value: string) => uuid.safeParse(value).data ?? null,
  serialize: (value: string) => value,
});

function useHeldPage(scope: string, page: IssuePage | null): IssuePage | null {
  const [held, setHeld] = useState({ scope, page });
  if (page ? held.page !== page : held.scope !== scope) {
    setHeld({ scope, page });
  }
  return page ?? (held.scope === scope ? held.page : null);
}

export function useRunIssuesView(
  workspaceId: string,
  runId: string,
  allowed: boolean,
) {
  const [severity, setSeverity] = useQueryState("severity", severityParser);
  const [group, setGroup] = useQueryState("group", groupParser);
  const [expanded, setExpanded] = useState(false);
  const query = { runId, severity, group };
  const top = useRunIssues(workspaceId, { ...query, all: false }, allowed);
  const more = allowed && expanded;
  const every = useRunIssues(workspaceId, { ...query, all: true }, more);
  const page = useHeldPage(`${runId} ${group}`, top.resource.data);
  const failed = expanded && every.resource.status === "error";
  const open = expanded && !failed;
  const full = open && every.resource.data !== null;
  const shown = full ? every : top;
  return {
    severity,
    page,
    top,
    expanded: open,
    full,
    ready: top.resource.data !== null,
    rows: shown.resource.data?.data ?? [],
    loadingMore: open && !full,
    moreError: failed ? every.resource.error : null,
    choose: (next: Severity | null) => {
      setExpanded(false);
      void setSeverity(next);
    },
    clearGroup: () => void setGroup(null),
    clearAll: () => {
      void setSeverity(null);
      void setGroup(null);
    },
    toggle: () => (failed ? every.retry() : setExpanded((was) => !was)),
  };
}

export type RunIssuesView = ReturnType<typeof useRunIssuesView>;
// E6's issues table state: severity and group (a UUID) in the address, the counts held across a filter, the top 8 or the full read.
