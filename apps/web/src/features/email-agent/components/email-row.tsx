import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import type { EmailRowView } from "../lib/email-row-view";
import type { EmailsWords } from "../lib/emails-words";
import { EmailConfidence } from "./email-confidence";
import { EmailDetail } from "./email-detail";
import { EmailSender } from "./email-sender";
import { EmailSubject } from "./email-subject";

type EmailRowProps = {
  row: EmailRowView;
  words: EmailsWords;
  canOpen: boolean;
};

export function EmailRow({ row, words, canOpen }: EmailRowProps) {
  return (
    <TableRow>
      <TableCell className="ps-card-inline tabular-nums">{row.time}</TableCell>
      <TableCell className="max-w-figure-grid">
        <EmailSender sender={row.sender} />
      </TableCell>
      <TableCell className="min-w-figure-grid py-1 whitespace-normal">
        <EmailSubject
          row={row}
          canOpen={canOpen}
          reason={words.subject.noAccess}
        />
      </TableCell>
      <TableCell className="max-w-figure-grid whitespace-normal">
        <DeferredTooltip content={row.type}>
          <span
            tabIndex={0}
            className="line-clamp-2 rounded-sm focus-visible:focus-ring"
          >
            {row.type}
          </span>
        </DeferredTooltip>
      </TableCell>
      <TableCell numeric>
        <EmailConfidence confidence={row.confidence} dash={words.dash} />
      </TableCell>
      <TableCell numeric className="max-wide:hidden">
        <span className={row.files.none ? "text-text-muted" : undefined}>
          {row.files.text}
        </span>
      </TableCell>
      <TableCell className="pe-card-inline whitespace-normal">
        <EmailDetail state={row.state} detail={row.detail} />
      </TableCell>
    </TableRow>
  );
}
// One email's row in F2's table (F2 §4): time, sender, subject, type, confidence or dash, files from 1600 up, and state with detail.
