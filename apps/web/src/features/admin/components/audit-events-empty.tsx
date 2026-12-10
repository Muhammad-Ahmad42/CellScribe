import { Button } from "@/components/ui/button";

import type { AuditWords } from "../lib/audit-words";

type AuditEventsEmptyProps = {
  words: AuditWords;
  filtered: boolean;
  onClear: () => void;
};

export function AuditEventsEmpty(props: AuditEventsEmptyProps) {
  const { words, filtered, onClear } = props;
  const { empty } = words;
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline pb-card-block">
      <span className="font-semibold">
        {filtered ? empty.filteredTitle : empty.title}
      </span>
      <span className="text-meta text-text-muted">
        {filtered ? empty.filteredLine : empty.line}
      </span>
      {filtered ? (
        <Button size="sm" onClick={onClear}>
          {words.events.clear}
        </Button>
      ) : null}
    </div>
  );
}
// J14's two empty states (J14 §8): no event yet, with no button; or the filters match nothing, with "Clear the filters".
