import { readFileSync } from "node:fs";
import { join } from "node:path";

import { useState } from "react";

import {
  type ApprovalReason,
  type RejectStatus,
  type RejectSubject,
  rejectText,
  type RejectValues,
  type RejectWords,
  rejectWordsSchema,
} from "@/lib/approvals";

import { RejectDialog } from "./reject-dialog";

export const rejectWords: RejectWords = rejectWordsSchema.parse(
  JSON.parse(
    readFileSync(join(process.cwd(), "messages/en/reject.json"), "utf8"),
  ),
);

type HarnessProps = {
  reasons: readonly ApprovalReason[];
  subject?: RejectSubject;
  status?: RejectStatus;
  loading?: boolean;
  draft?: RejectValues | null;
  onSubmit?: (values: RejectValues) => void;
  onDraftChange?: (values: RejectValues) => void;
  onClose?: () => void;
};

export function RejectHarness(props: HarnessProps) {
  const [open, setOpen] = useState(true);
  const subject = props.subject ?? { type: "note", context: "page" };
  return (
    <RejectDialog
      open={open}
      subject={rejectText(rejectWords, subject)}
      reasons={props.loading ? null : props.reasons}
      status={props.status ?? { kind: "idle" }}
      draft={props.draft}
      onDraftChange={props.onDraftChange}
      onSubmit={props.onSubmit ?? (() => undefined)}
      onClose={() => {
        setOpen(false);
        props.onClose?.();
      }}
    />
  );
}
// Test kit for O7: its real words from the message file and a harness that holds the dialog open over given reasons.
