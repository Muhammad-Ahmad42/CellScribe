import {
  circleCheckGlyph,
  circleXGlyph,
  clockGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillWords } from "@/lib/approvals";

import type { ApprovalWords } from "../lib/approval-words";
import type { Approval } from "../schemas/approval-schema";

type DecisionPillProps = { item: Approval; words: ApprovalWords["decided"] };

function approvedText(item: Approval, words: ApprovalWords["decided"]) {
  const sent = item.sent_at !== null;
  if (item.decision === "edited") {
    return sent ? words.editedAndSent : words.editedAndApproved;
  }
  return sent ? words.approvedAndSent : words.approved;
}

export function DecisionPill({ item, words }: DecisionPillProps) {
  if (item.status === "expired") {
    return (
      <Pill tone="neutral" icon={clockGlyph}>
        {words.expired}
      </Pill>
    );
  }
  if (item.decision === "rejected") {
    return (
      <Pill tone="neutral" icon={circleXGlyph}>
        {fillWords(words.rejected, { reason: item.reason_label ?? "" })}
      </Pill>
    );
  }
  return (
    <Pill tone="success" icon={circleCheckGlyph}>
      {approvedText(item, words)}
    </Pill>
  );
}
// A decision in Decided today (E7 §4.3, §8): approved, sent or edited in success; rejected with its reason or expired in neutral.
