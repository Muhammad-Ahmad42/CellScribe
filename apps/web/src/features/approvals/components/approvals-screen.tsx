"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import type { RejectWords } from "@/lib/approvals";

import { useSummaryView } from "../hooks/use-approvals-summary";
import type { ApprovalWords } from "../lib/approval-words";
import { ApprovalRulesCard } from "./approval-rules-card";
import { ApprovalsDenied } from "./approvals-denied";
import { ApprovalsHeader } from "./approvals-header";
import { ApprovalsMain } from "./approvals-main";

export type ApprovalsScreenProps = {
  words: ApprovalWords;
  access: AccessWords;
  reject: RejectWords;
};

export function ApprovalsScreen({
  words,
  access,
  reject,
}: ApprovalsScreenProps) {
  const summary = useSummaryView();
  if (summary.denied) {
    const error = summary.denied;
    return <ApprovalsDenied words={access} page={words.title} error={error} />;
  }
  return (
    <>
      <ApprovalsHeader words={words} />
      <div className="flex flex-wrap items-start gap-page-region">
        <ApprovalsMain {...{ words, access, reject, summary }} />
        <ApprovalRulesCard words={words} access={access} />
      </div>
    </>
  );
}
// E7 Approvals (E7 §4): the header, the list column and the side card, or A8 in place when the summary answers 403.
