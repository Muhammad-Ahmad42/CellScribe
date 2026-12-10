"use client";

import { useMemo } from "react";

import { useFrameWorkspace } from "@/lib/frame";
import { hrefFor } from "@/lib/navigation";
import {
  canIn,
  type Me,
  type MeOrganisation,
  useMe,
  useSessionScope,
} from "@/lib/session";

import { useConfirmLeave, useUnsavedState } from "@/lib/unsaved";

import { openWorkspace } from "../lib/full-load";
import { choicesOf, type WorkspaceChoice } from "../lib/workspace-choices";

export interface WorkspaceSwitcherState {
  choices: WorkspaceChoice[];
  current: WorkspaceChoice | null;
  organisation: MeOrganisation | null;
  manageHref: string | null;
  choose(choice: WorkspaceChoice): boolean;
}

function organisationOf(me: Me | null, scopeOrganisation: string | null) {
  const organisations = me?.organisations ?? [];
  return (
    organisations.find(({ id }) => id === scopeOrganisation) ??
    organisations.find(({ is_admin }) => is_admin) ??
    organisations[0] ??
    null
  );
}

export function useWorkspaceSwitcher(): WorkspaceSwitcherState {
  const me = useMe();
  const scope = useSessionScope();
  const confirmLeave = useConfirmLeave();
  const unsaved = useUnsavedState((state) => state.dirty.size > 0);
  const shownId = useFrameWorkspace()?.id ?? null;
  const pageId = scope && "workspaceId" in scope ? scope.workspaceId : null;
  const scopeOrganisation =
    scope && "organisationId" in scope ? scope.organisationId : null;
  return useMemo(() => {
    const choices = choicesOf(me, shownId);
    const organisation = organisationOf(me, scopeOrganisation);
    const manageHref =
      organisation &&
      canIn(me, "workspaces.read", { organisationId: organisation.id })
        ? hrefFor("organisation.workspaces", {
            organisationId: organisation.id,
          })
        : null;
    const choose = (choice: WorkspaceChoice) => {
      if (choice.id === pageId) return false;
      void confirmLeave("switch").then((leave) => {
        if (leave) openWorkspace(choice.id, choice.startRoute);
      });
      return !unsaved;
    };
    const current = choices.find((choice) => choice.current) ?? null;
    return { choices, current, organisation, manageHref, choose };
  }, [me, shownId, pageId, scopeOrganisation, confirmLeave, unsaved]);
}
// O1's state in the page's scope: memberships, the frame's workspace as current, the organisation, and a choice that leaves or closes.
