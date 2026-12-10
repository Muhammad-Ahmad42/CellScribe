"use client";

import type { ReactNode } from "react";

import { Drawer } from "@/components/overlays/drawer";
import { useConfirmLeave } from "@/lib/unsaved";

import { focusDrawerHeading } from "../lib/recipient-list-focus";

type RecipientListShellProps = {
  title: ReactNode;
  description?: ReactNode;
  closeLabel: string;
  footer?: ReactNode;
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
};

export function RecipientListShell(props: RecipientListShellProps) {
  const { title, description, closeLabel, footer, busy, onClose } = props;
  const confirmLeave = useConfirmLeave();
  const close = async () => {
    if (busy) return;
    if (await confirmLeave("leave")) onClose();
  };
  return (
    <Drawer
      open
      onOpenChange={(next) => !next && void close()}
      onOpenAutoFocus={focusDrawerHeading}
      title={<span className="block truncate">{title}</span>}
      description={description}
      closeLabel={closeLabel}
      footer={footer}
    >
      {props.children}
    </Drawer>
  );
}
// J11's drawer (J11 §4 item 6): the kit Drawer at every width, opening on its heading, closing through the unsaved-changes guard.
