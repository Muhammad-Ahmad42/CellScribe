"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { ApprovalWords } from "../lib/approval-words";
import type { Approval } from "../schemas/approval-schema";

type DecidedByProps = {
  item: Approval;
  userId: string | null;
  words: ApprovalWords["decided"];
};

const DASH = "—";

export function DecidedBy({ item, userId, words }: DecidedByProps) {
  if (!item.decided_by) {
    return (
      <DeferredTooltip content={words.expiredBy}>
        <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
          <span aria-hidden="true">{DASH}</span>
          <VisuallyHidden>{words.expiredBy}</VisuallyHidden>
        </span>
      </DeferredTooltip>
    );
  }
  return item.decided_by.id === userId ? words.you : item.decided_by.name;
}
// Who decided (E7 §6): "You" for the signed-in person, else the name; an expired item's dash explains itself in a tooltip.
