"use client";

import { RejectDialog } from "@/components/overlays/reject-dialog";
import {
  rejectText,
  type RejectWords,
  useApprovalReasons,
} from "@/lib/approvals";

import { type PackDecideCall, usePackReject } from "../hooks/use-pack-reject";
import type { ComplianceWords } from "../lib/compliance-words";
import type { CompliancePack } from "../schemas/compliance-pack-schema";

export type CompliancePackRejectDialogProps = {
  pack: CompliancePack;
  words: ComplianceWords;
  reject: RejectWords;
  decide: PackDecideCall;
  onClose: (decided: boolean) => void;
};

export function CompliancePackRejectDialog(
  props: CompliancePackRejectDialogProps,
) {
  const { pack, words, reject, decide, onClose } = props;
  const flow = usePackReject(pack, decide, words, onClose);
  const reasons = useApprovalReasons("report");
  const subject = rejectText(reject, {
    type: "report",
    context: "page",
    label: pack.label,
  });
  return (
    <RejectDialog
      open
      subject={subject}
      reasons={reasons.reasons}
      reasonsFailed={reasons.failed}
      status={flow.status}
      draft={flow.draft.draft}
      onDraftChange={flow.draft.keep}
      onSubmit={(values) => void flow.submit(values)}
      onClose={() => onClose(false)}
    />
  );
}
// O7 over G3 (G3 §9): the reasons for a report, since O7 has none for packs yet; the pack's hash sent with the rejection.
