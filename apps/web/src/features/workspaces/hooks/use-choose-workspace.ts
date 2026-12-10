"use client";

import { useMemo } from "react";

import { useLastWorkspace } from "@/lib/navigation";
import { hrefFor } from "@/lib/navigation";
import {
  canIn,
  useMe,
  useSessionActions,
  useSessionStatus,
} from "@/lib/session";

import { openWorkspace } from "../lib/full-load";
import { choicesOf, type WorkspaceChoice } from "../lib/workspace-choices";

export function useChooseWorkspace() {
  const me = useMe();
  const { status, error } = useSessionStatus();
  const { retry } = useSessionActions();
  const lastVisited = useLastWorkspace();
  const choices = useMemo(() => choicesOf(me, lastVisited), [me, lastVisited]);
  const manageHref = useMemo(() => {
    const organisation = me?.organisations.find(({ id }) =>
      canIn(me, "workspaces.read", { organisationId: id }),
    );
    return organisation
      ? hrefFor("organisation.workspaces", { organisationId: organisation.id })
      : null;
  }, [me]);
  return {
    status,
    error,
    choices,
    manageHref,
    retry: () => void retry(),
    open: (choice: WorkspaceChoice) =>
      openWorkspace(choice.id, choice.startRoute),
  };
}
// B4's state (B4 §6): the memberships as /v1/me returns them, the last visited one from its cookie, and the way to I1 for an admin.
