"use client";

import { parseAsString, useQueryState } from "nuqs";
import { useMemo } from "react";

import { pickWorkspace, useLastWorkspace } from "@/lib/navigation";
import { type MeWorkspace, useMe } from "@/lib/session";
import { useConfirmLeave } from "@/lib/unsaved";

function lastFirst(
  workspaces: readonly MeWorkspace[],
  lastId: string | null,
): MeWorkspace[] {
  const last = workspaces.find(({ id }) => id === lastId);
  if (!last) return [...workspaces];
  return [last, ...workspaces.filter(({ id }) => id !== lastId)];
}

export function usePreferencesWorkspace() {
  const me = useMe();
  const lastId = useLastWorkspace();
  const confirmLeave = useConfirmLeave();
  const [asked, setAsked] = useQueryState(
    "workspace",
    parseAsString.withOptions({ history: "replace" }),
  );
  const chosen = useMemo(
    () => pickWorkspace(me, asked, lastId),
    [me, asked, lastId],
  );
  const workspaces = useMemo(
    () => lastFirst(me?.workspaces ?? [], lastId),
    [me, lastId],
  );
  const choose = async (id: string) => {
    if (id === chosen?.id) return;
    if (!(await confirmLeave("switch"))) return;
    void setAsked(id);
  };
  const organisationId = me?.organisations[0]?.id ?? null;
  return { ready: me !== null, chosen, workspaces, choose, organisationId };
}
// J2's workspace being edited (J2 §6, J2-Q1): ?workspace= when a membership, else the last one, else the first; a change asks first.
