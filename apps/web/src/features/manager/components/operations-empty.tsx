import { EmptyState } from "@/components/feedback/empty-state";
import { inboxGlyph } from "@/components/ui/icons";
import { fillTemplate, formatShortDay } from "@/lib/format";

import type { OperationsWords } from "../lib/operations-words";
import type { Operations } from "../schemas/operations-schema";

type EmptyProps = { view: Operations; words: OperationsWords };

export function OperationsEmpty({ view, words }: EmptyProps) {
  return (
    <EmptyState
      icon={inboxGlyph}
      title={words.empty.title}
      description={fillTemplate(words.empty.line, {
        from: formatShortDay(view.from),
        to: formatShortDay(view.to),
      })}
    />
  );
}
// H3's empty state (H3 §8): nothing arrived in the period, with no button; the period dropdown above is the way out.
