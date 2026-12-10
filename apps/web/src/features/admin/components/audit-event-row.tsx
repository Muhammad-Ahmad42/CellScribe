import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { TextButton } from "@/components/ui/text-button";
import { fillTemplate, formatCount } from "@/lib/format";

import type { AuditRowView } from "../lib/audit-view";
import type { AuditWords } from "../lib/audit-words";
import { AuditTargetCell } from "./audit-target-cell";

type AuditEventRowProps = {
  row: AuditRowView;
  words: AuditWords;
  onOpen: (seq: number) => void;
};

export function AuditEventRow({ row, words, onOpen }: AuditEventRowProps) {
  const { seq } = row;
  return (
    <TableRow data-event={seq ?? undefined}>
      <TableCell className="ps-card-inline whitespace-nowrap tabular-nums">
        <time dateTime={row.at}>{row.when}</time>
      </TableCell>
      <TableCell className="whitespace-normal">
        <span className="flex flex-col">
          <span className="font-medium">{row.who}</span>
          {row.sub ? (
            <span className="text-meta text-text-muted">{row.sub}</span>
          ) : null}
        </span>
      </TableCell>
      <TableCell className="whitespace-normal">
        {seq === null ? (
          row.label
        ) : (
          <TextButton
            data-open-event={seq}
            aria-label={fillTemplate(words.row.open, { label: row.label })}
            onClick={() => onOpen(seq)}
          >
            {row.label}
          </TextButton>
        )}
      </TableCell>
      <TableCell className="whitespace-normal">
        <AuditTargetCell target={row.target} words={words} />
      </TableCell>
      <TableCell numeric className="pe-card-inline">
        {seq === null ? words.row.dash : formatCount(seq)}
      </TableCell>
    </TableRow>
  );
}
// One event's row (J14 §4.1): when to the second, who with its kind, what as the button that opens it, the target, and its place.
