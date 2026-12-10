"use client";

import { useEffect } from "react";
import { useStore } from "zustand";

import { openStore } from "@/lib/reads";
import { useScopedStore, useShallowStore } from "@/lib/store";

import { reloadFirst, showMore } from "../store/invitation-actions";
import {
  createInvitationListStore,
  createMoreStore,
  invitationsStoreKey,
} from "../store/invitations-store";
import { useInvitationsWorkspace } from "./use-invitations-workspace";

export function useWorkspaceInvitations() {
  const workspace = useInvitationsWorkspace();
  const { workspaceId } = workspace;
  const name = invitationsStoreKey(workspaceId ?? "none");
  const more = useScopedStore(`${name}:more`, createMoreStore);
  const list = useScopedStore(name, () =>
    createInvitationListStore(workspaceId ?? "", more),
  );
  useEffect(() => {
    if (workspaceId) openStore(list);
  }, [workspaceId, list]);
  const resource = useShallowStore(list, (state) => state.resource);
  return {
    ...workspace,
    resource,
    more: useStore(more),
    retry: () => void list.getState().refresh(),
    showMore: () => showMore(list, more, workspaceId ?? ""),
    reload: () => reloadFirst(list, more),
  };
}
// Reads the scope's workspace invitations: the first page, "Show more", and a reload that puts the rows just sent first.
