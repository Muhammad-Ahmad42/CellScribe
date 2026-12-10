import type { Ref } from "react";

import { fillWords, timeText } from "../lib/format-figures";
import type { IssueWords } from "../lib/issue-words";
import type { Note } from "../lib/worklist-types";

type NoteDecisionLineProps = {
  note: Note;
  meId: string | null;
  zone: string;
  words: IssueWords;
  ref?: Ref<HTMLParagraphElement>;
};

export function NoteDecisionLine({
  note,
  meId,
  zone,
  words,
  ref,
}: NoteDecisionLineProps) {
  const { own } = words;
  const approval = note.approval;
  if (!approval) return null;
  const by = approval.decided_by;
  const name = by && by.id === meId ? own.you : (by?.name ?? "");
  const time = approval.decided_at ? timeText(approval.decided_at, zone) : "";
  const line =
    note.state === "expired"
      ? own.expiredLine
      : fillWords(
          note.state === "rejected" ? own.rejectedLine : own.approvedLine,
          {
            name,
            time,
            reason: approval.reason_label ?? "",
          },
        );
  return (
    <p ref={ref} tabIndex={-1} className="text-secondary outline-none">
      {line}
    </p>
  );
}
// The decided note's line (D4 §4.3): "Approved by you at 08:41.", "Rejected by … · {reason}." or the expiry line; focus lands here.
