"use client";

import { createElement } from "react";

import { useOpenedPart } from "@/components/overlays/use-opened-part";
import { createChunk } from "@/lib/chunks";

import type {
  UsersConfirmation,
  UsersConfirmDialogProps,
} from "./users-confirm-dialog";

const dialog = createChunk<UsersConfirmDialogProps>(
  async () => (await import("./users-confirm-dialog")).UsersConfirmDialog,
);

type UsersConfirmProps = Omit<UsersConfirmDialogProps, "confirmation"> & {
  confirmation: UsersConfirmation | null;
};

export function UsersConfirm({ confirmation, ...rest }: UsersConfirmProps) {
  const view = useOpenedPart(dialog, {
    open: confirmation !== null,
    failed: rest.words.toasts.openFailed,
    onFailed: rest.onClose,
  });
  if (!confirmation || !view) return null;
  return createElement(view, { ...rest, confirmation });
}
// O13 for J3 (B69): the dialog's code loads as it opens, and a failed load says so in a toast and closes it.
