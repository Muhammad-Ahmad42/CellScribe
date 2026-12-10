import type { AuditRowView } from "../lib/audit-view";
import type { AuditWords } from "../lib/audit-words";
import { AuditEventCard } from "./audit-event-card";

type AuditEventCardsProps = {
  rows: readonly AuditRowView[];
  words: AuditWords;
  onOpen: (seq: number) => void;
};

export function AuditEventCards({ rows, words, onOpen }: AuditEventCardsProps) {
  return (
    <ul className="m-0 flex list-none flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((row) => (
        <li key={row.id}>
          <AuditEventCard row={row} words={words} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}
// J14's rows as cards on a phone (J14 §10), one list item each; the table hides at the same width.
