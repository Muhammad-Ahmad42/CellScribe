"use client";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { SentWords } from "../lib/sent-replies-words";

type SentApproverProps = { name: string | null; words: SentWords };

export function SentApprover({ name, words }: SentApproverProps) {
  if (name) return name;
  return (
    <DeferredTooltip content={words.dashReason}>
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        <span aria-hidden="true">{words.dash}</span>
        <VisuallyHidden>{words.dashReason}</VisuallyHidden>
      </span>
    </DeferredTooltip>
  );
}
// Who approved a sent reply (F6 §8): the name or "You", or a dash whose reason is in its tooltip and accessible name.
