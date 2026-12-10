"use client";

import { useState } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { useVerifyAgain } from "@/components/feedback/use-verify-again";
import { fillTemplate } from "@/lib/format";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import type { RowBusy } from "../lib/access-row-view";
import { focusAfterRemoval, focusRow } from "../lib/workspace-access-focus";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import type { Membership } from "../schemas/workspace-access-schema";
import {
  changeMembershipRole,
  endMembership,
} from "../store/memberships-actions";
import type { MembershipListStore } from "../store/memberships-store";
import { useRowRefusal } from "./use-row-refusal";

type WritesInput = {
  store: MembershipListStore;
  organisationId: string;
  userId: string | null;
  words: WorkspaceAccessWords;
  access: AccessWords;
  onRemovedLast: () => void;
};

type Shared = WritesInput & {
  setBusy: (busy: RowBusy) => void;
  refuse: ReturnType<typeof useRowRefusal>;
  done: (template: string, row: Membership) => void;
};

function useShared(input: WritesInput) {
  const { show } = useToast();
  const { refresh } = useSessionActions();
  const [busy, setBusy] = useState<RowBusy>(null);
  const [changed, setChanged] = useState(false);
  const [mfa, setMfa] = useState(false);
  const reload = () => void input.store.getState().refresh();
  const onChanged = () => setChanged(true);
  const onMfa = () => setMfa(true);
  const refuse = useRowRefusal({ ...input, reload, onChanged, onMfa });
  const done = (template: string, row: Membership) => {
    const message = fillTemplate(template, {
      name: row.user.display_name,
      workspace: row.workspace.name,
      role: row.role.label,
    });
    show({ tone: "status", message });
    if (row.user.id === input.userId) void refresh();
  };
  const shared: Shared = { ...input, setBusy, refuse, done };
  return { shared, busy, changed, mfa, dismiss: () => setChanged(false) };
}

function saveRoleWith(shared: Shared) {
  const { store, organisationId, words, setBusy, refuse, done } = shared;
  const save = async (row: Membership, role: string): Promise<boolean> => {
    setBusy({ id: row.id, kind: "changing" });
    const outcome = await changeMembershipRole(
      store,
      organisationId,
      row,
      role,
    );
    setBusy(null);
    if (!outcome.ok) {
      refuse(
        outcome.error,
        words.toasts.changeFailed,
        () => void save(row, role),
      );
      return false;
    }
    done(words.toasts.changed, outcome.value);
    focusRow(row.id, "change");
    return true;
  };
  return save;
}

function removeWith(shared: Shared) {
  const { store, organisationId, words, setBusy, refuse, done } = shared;
  const remove = async (row: Membership): Promise<void> => {
    const ids = store.getState().resource.data?.items.map(({ id }) => id) ?? [];
    setBusy({ id: row.id, kind: "removing" });
    const outcome = await endMembership(store, organisationId, row);
    setBusy(null);
    if (!outcome.ok) {
      return refuse(
        outcome.error,
        words.toasts.removeFailed,
        () => void remove(row),
      );
    }
    done(words.toasts.removed, row);
    focusAfterRemoval(ids, row.id, shared.onRemovedLast);
  };
  return remove;
}

export function useMembershipWrites(input: WritesInput) {
  const { shared, busy, changed, mfa, dismiss } = useShared(input);
  return {
    busy,
    changed,
    mfa,
    verify: useVerifyAgain(),
    dismissChanged: dismiss,
    saveRole: saveRoleWith(shared),
    remove: removeWith(shared),
  };
}

export type MembershipWrites = ReturnType<typeof useMembershipWrites>;
// I2's row writes (I2 §7): one role change or removal at a time, its toast and focus, the fresh check, the session read for one's own row.
