import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import type { SentRowView } from "../lib/sent-reply-row-view";
import type { SentWords } from "../lib/sent-replies-words";
import { SentApprover } from "./sent-approver";
import { SentEmailRun } from "./sent-email-run";
import { SentRecipients } from "./sent-recipients";
import { SentReleasePill } from "./sent-release-pill";
import { SentSubject } from "./sent-subject";

type SentReplyRowProps = { row: SentRowView; words: SentWords };

export function SentReplyRow({ row, words }: SentReplyRowProps) {
  return (
    <TableRow>
      <TableCell className="min-w-figure-grid py-2 ps-card-inline whitespace-normal">
        <SentSubject row={row} />
        <span className="line-clamp-2 text-meta text-text-muted">
          {row.kind}
          {row.thread ? ` · ${row.thread}` : ""}
        </span>
      </TableCell>
      <TableCell className="max-w-kpi-grid">
        <SentRecipients to={row.to} />
      </TableCell>
      <TableCell>
        <SentReleasePill release={row.release} />
      </TableCell>
      <TableCell>
        <SentApprover name={row.approver} words={words} />
      </TableCell>
      <TableCell numeric>
        <time dateTime={row.sent.at} className="tabular-nums">
          {row.sent.text}
        </time>
      </TableCell>
      <TableCell numeric>
        <SentEmailRun row={row} words={words} />
      </TableCell>
    </TableRow>
  );
}
// One sent reply's row in F6's table (F6 §4): subject with its kind and thread, recipients, release, approver, time and "Email run".
