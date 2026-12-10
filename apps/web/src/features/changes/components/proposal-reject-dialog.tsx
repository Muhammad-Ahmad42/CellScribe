"use client";

import { RejectDialog } from "@/components/overlays/reject-dialog";
import {
  rejectText,
  type RejectWords,
  useApprovalReasons,
} from "@/lib/approvals";
import { displayName } from "@/lib/format";

import type { ProposalDecisionFlow } from "../hooks/use-proposal-decision";
import { useProposalReject } from "../hooks/use-proposal-reject";
import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";

export type ProposalRejectDialogProps = {
  proposal: ChangeProposal;
  flow: ProposalDecisionFlow;
  words: ProposalWords;
  reject: RejectWords;
  onClose: () => void;
};

export function ProposalRejectDialog(props: ProposalRejectDialogProps) {
  const { proposal, flow, words, reject, onClose } = props;
  const form = useProposalReject(proposal, flow, words, onClose);
  const reasons = useApprovalReasons("change_draft");
  const subject = rejectText(reject, {
    type: "change_draft",
    context: "page",
    label: displayName(proposal.summary),
  });
  return (
    <RejectDialog
      open
      subject={subject}
      reasons={reasons.reasons}
      reasonsFailed={reasons.failed}
      status={form.status}
      draft={form.draft.draft}
      onDraftChange={form.draft.keep}
      onSubmit={(values) => void form.submit(values)}
      onClose={onClose}
    />
  );
}
// O7 over D14 (D14 §9): a change draft's reasons and words, its draft kept, and the rejection through the page's store.
