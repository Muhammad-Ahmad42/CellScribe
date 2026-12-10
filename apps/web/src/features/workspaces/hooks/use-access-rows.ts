"use client";

import { useRef, useState } from "react";

import { type RowEvents, rowViews } from "../lib/access-row-view";
import { focusRow } from "../lib/workspace-access-focus";
import type {
  Membership,
  MembershipOptions,
} from "../schemas/workspace-access-schema";
import type { MembershipWrites } from "./use-membership-writes";

type RowsInput = {
  items: readonly Membership[];
  options: MembershipOptions | null;
  userId: string | null;
  writes: MembershipWrites;
};

function useRemoving(writes: MembershipWrites) {
  const [removing, setRemoving] = useState<Membership | null>(null);
  const trigger = useRef<HTMLElement | null>(null);
  const confirmed = useRef(false);
  return {
    row: removing,
    open: (row: Membership, from: HTMLElement) => {
      trigger.current = from;
      confirmed.current = false;
      setRemoving(row);
    },
    confirm: () => {
      confirmed.current = true;
      if (removing) void writes.remove(removing);
    },
    close: () => {
      setRemoving(null);
      if (confirmed.current) return;
      requestAnimationFrame(() => trigger.current?.focus());
    },
  };
}

export function useAccessRows(input: RowsInput) {
  const { writes } = input;
  const [editing, setEditing] = useState<string | null>(null);
  const dialog = useRemoving(writes);
  const views = rowViews({ ...input, editing, busy: writes.busy });
  const events: RowEvents = {
    onEdit: (row) => setEditing(row.id),
    onCancel: () => {
      if (editing) focusRow(editing, "change");
      setEditing(null);
    },
    onSave: (row, role) =>
      void writes.saveRole(row, role).then((saved) => {
        if (saved) setEditing(null);
      }),
    onRemove: dialog.open,
  };
  return { views, events, dialog };
}
// I2's row state (I2 §7): one row in edit mode at a time, which row O13 asks about, and focus back on "Remove access" when it is kept.
