"use client";

import type { ComponentProps } from "react";

import { ActionButton } from "@/components/ui/action-button";
import type { Button } from "@/components/ui/button";
import { useCan } from "@/lib/session";

type KnowledgeAddButtonProps = Pick<
  ComponentProps<typeof Button>,
  "kind" | "size" | "className"
> & {
  label: string;
  reason: string;
  onAdd: () => void;
};

export function KnowledgeAddButton(props: KnowledgeAddButtonProps) {
  const { label, reason, onAdd, ...look } = props;
  const allowed = useCan("knowledge.manage");
  return (
    <ActionButton
      allowed={allowed}
      reason={reason}
      onClick={onAdd}
      data-knowledge-add
      {...look}
    >
      {label}
    </ActionButton>
  );
}
// "Add a document" (D12 §7): opens the panel with knowledge.manage; without it aria-disabled and focusable, with its reason.
