"use client";

import { ActionButton } from "@/components/ui/action-button";

import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";

type ProposalDecisionActionsProps = {
  proposal: ChangeProposal;
  busy: boolean;
  words: ProposalWords;
  onApprove: () => void;
  onReject: () => void;
};

const BAR =
  "flex flex-wrap gap-2 max-tablet:fixed max-tablet:inset-x-0 max-tablet:bottom-[calc(var(--spacing-bottombar)+env(safe-area-inset-bottom))] max-tablet:z-(--z-sticky) max-tablet:flex-col max-tablet:border-t max-tablet:border-border max-tablet:bg-panel max-tablet:p-3";

export function ProposalDecisionActions(props: ProposalDecisionActionsProps) {
  const { proposal, busy, words } = props;
  const buttons = [
    { action: "approve", kind: "primary", onAct: props.onApprove },
    { action: "reject", kind: "secondary", onAct: props.onReject },
  ] as const;
  const shown = buttons.flatMap((button) => {
    const allowed = proposal.allowed_actions.includes(button.action);
    const held = proposal.withheld_actions.find(
      (each) => each.action === button.action,
    );
    return allowed || held ? [{ ...button, allowed, held }] : [];
  });
  if (proposal.status !== "pending" || !shown.length) return null;
  return (
    <div className={BAR}>
      {shown.map((button) => (
        <ActionButton
          key={button.action}
          kind={button.kind}
          allowed={button.allowed && !busy}
          reason={button.held?.reason}
          onClick={button.onAct}
          className="max-tablet:w-full"
        >
          {words.decision[button.action]}
        </ActionButton>
      ))}
    </div>
  );
}
// D14's Approve and Reject (D14 §7, §10): enabled, disabled with the API's reason, or absent; a fixed stacked bar on phones.
