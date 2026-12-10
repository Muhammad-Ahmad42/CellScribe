"use client";

import { ActionButton } from "@/components/ui/action-button";
import { useCan, useFlag } from "@/lib/session";

import type { EnergyWords } from "../lib/energy-words";

type EnergyOpenProposalProps = {
  words: EnergyWords;
  onOpen: () => void;
  block?: boolean;
};

export function EnergyOpenProposal({
  words,
  onOpen,
  block,
}: EnergyOpenProposalProps) {
  const flagged = useFlag("change_proposals");
  const allowed = useCan("change_proposals.read");
  if (!flagged) return null;
  return (
    <ActionButton
      kind="tertiary"
      size="sm"
      className={block ? "max-tablet:w-full" : undefined}
      allowed={allowed}
      reason={words.row.openReason}
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
    >
      {words.row.open}
    </ActionButton>
  );
}
// "Open proposal" of a candidate that waits (D13 §7): hidden without change_proposals, disabled with its reason without the read.
