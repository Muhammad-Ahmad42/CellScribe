import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import type { AuditEventsView } from "../hooks/use-audit-events";
import type { AuditRowView } from "../lib/audit-view";
import type { AuditWords } from "../lib/audit-words";
import { AuditEventCards } from "./audit-event-cards";
import { AuditEventsEmpty } from "./audit-events-empty";
import { AuditEventsFooter } from "./audit-events-footer";
import { AuditEventsSkeleton } from "./audit-events-skeleton";
import { AuditEventsTable } from "./audit-events-table";

type AuditEventsBodyProps = {
  words: AuditWords;
  access: AccessWords;
  events: AuditEventsView;
  rows: readonly AuditRowView[];
  zone: string;
  filtered: boolean;
  onClear: () => void;
  onOpen: (seq: number) => void;
};

export function AuditEventsBody(props: AuditEventsBodyProps) {
  const { words, access, events, rows, zone, onOpen } = props;
  const { resource, more } = events;
  if (resource.status === "error") {
    return (
      <PartError
        className="m-4 mt-0 panel-backdrop-none"
        title={words.events.errorTitle}
        error={resource.error}
        access={access}
        onRetry={events.retry}
      />
    );
  }
  if (!resource.data) return <AuditEventsSkeleton framed={false} />;
  if (resource.status === "empty") {
    const { filtered, onClear } = props;
    return <AuditEventsEmpty {...{ words, filtered, onClear }} />;
  }
  return (
    <>
      <AuditEventsTable {...{ rows, words, zone, onOpen }} />
      <AuditEventCards {...{ rows, words, onOpen }} />
      <AuditEventsFooter
        words={words}
        shown={rows.length}
        hasMore={Boolean(resource.data.nextCursor)}
        loading={more.status === "loading"}
        onMore={events.showMore}
      />
    </>
  );
}
// The events frame's body (J14 §8): its error with Retry, eight rows loading, an empty list, or the table, the cards and the footer.
