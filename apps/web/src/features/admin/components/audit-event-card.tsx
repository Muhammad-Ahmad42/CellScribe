import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import type { AuditRowView } from "../lib/audit-view";
import type { AuditWords } from "../lib/audit-words";

type AuditEventCardProps = {
  row: AuditRowView;
  words: AuditWords;
  onOpen: (seq: number) => void;
};

export function AuditEventCard({ row, words, onOpen }: AuditEventCardProps) {
  const { seq } = row;
  const target = row.target.kind === "none" ? words.row.dash : row.target.label;
  const line = fillTemplate(words.row.whoTarget, { who: row.who, target });
  const body = (
    <>
      <span className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-text">{row.label}</span>
        <time
          dateTime={row.at}
          className="text-meta text-text-muted tabular-nums"
        >
          {row.when}
        </time>
      </span>
      <span className="text-secondary text-text">{line}</span>
      {seq === null ? null : (
        <span className="text-meta text-text-muted tabular-nums">
          {fillTemplate(words.row.event, { seq })}
        </span>
      )}
    </>
  );
  return (
    <Card
      asChild={seq !== null}
      nested
      clickable={seq !== null}
      className="flex w-full flex-col gap-stack-tight px-card-compact-inline py-3 text-start"
    >
      {seq === null ? (
        <div>{body}</div>
      ) : (
        <button type="button" data-open-event={seq} onClick={() => onOpen(seq)}>
          {body}
        </button>
      )}
    </Card>
  );
}
// One event as a phone card (J14 §10): the label with its time, "{who} · {target}", and "Event {seq}"; the card opens the event.
