"use client";

import { useEffect, useRef, useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { useRead } from "@/lib/reads";

import { focusRow } from "../lib/workspace-access-focus";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import type { Membership } from "../schemas/workspace-access-schema";
import { accessOptionsSource } from "../store/memberships-store";
import { useAccessAnnounce } from "./use-access-announce";
import { useAccessContext } from "./use-access-context";
import { useAccessRows } from "./use-access-rows";
import { useMembershipWrites } from "./use-membership-writes";
import { useMemberships } from "./use-memberships";
import { useWorkspaceAccessQuery } from "./use-workspace-access-query";

function useAddOpener() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return {
    open,
    button,
    show: () => setOpen(true),
    close: (added: Membership | null) => {
      setOpen(false);
      if (added) focusRow(added.id, "name");
      else requestAnimationFrame(() => button.current?.focus());
    },
  };
}

function useUnknownFallback(
  query: ReturnType<typeof useWorkspaceAccessQuery>,
  known: readonly { id: string }[] | null,
  failed: number | null,
) {
  const { workspace, choose } = query;
  useEffect(() => {
    if (!workspace) return;
    const unknown = known && !known.some(({ id }) => id === workspace);
    if (unknown || failed === 422) choose(null);
  }, [workspace, known, failed, choose]);
}

export function useWorkspaceAccess(
  organisationId: string,
  words: WorkspaceAccessWords,
  access: AccessWords,
) {
  const query = useWorkspaceAccessQuery();
  const context = useAccessContext(organisationId);
  const options = useRead(accessOptionsSource(organisationId));
  const read = useMemberships(organisationId, query.workspace);
  const known = options.resource.data?.workspaces ?? null;
  useUnknownFallback(query, known, read.resource.error?.status ?? null);
  const panel = useRef<HTMLDivElement>(null);
  const writes = useMembershipWrites({
    ...{ store: read.store, organisationId, words, access },
    userId: context.userId,
    onRemovedLast: () => panel.current?.focus(),
  });
  const items = read.resource.data?.items ?? [];
  const rows = useAccessRows({
    ...{ items, writes, userId: context.userId },
    options: options.resource.data,
  });
  const announce = useAccessAnnounce(read, query.workspace, words);
  const chosen = known?.find(({ id }) => id === query.workspace) ?? null;
  const { button: addButton, ...add } = useAddOpener();
  return {
    ...{ query, context, known, chosen, read, writes, rows, announce },
    ...{ add, addButton, panel },
  };
}

export type WorkspaceAccess = ReturnType<typeof useWorkspaceAccess>;
// I2's page state (I2 §4, §7): the filter in the address, the session's view, the list, its rows and writes, and the add form's opener.
