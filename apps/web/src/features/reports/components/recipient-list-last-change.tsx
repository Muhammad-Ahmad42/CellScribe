import { fillTemplate } from "@/lib/format";

import {
  approvedLine,
  type LineContext,
  personName,
  waitedFor,
} from "../lib/recipient-list-lines";
import type { ListRow } from "../schemas/recipient-list-admin-schema";

type RecipientListLastChangeProps = { row: ListRow; context: LineContext };

export function RecipientListLastChange({
  row,
  context,
}: RecipientListLastChangeProps) {
  const { card } = context.words;
  const pending = row.pending_change;
  const label = pending ? card.waitingLabel : card.lastChange;
  const line = pending
    ? fillTemplate(card.waitingLine, {
        name: personName(pending.proposed_by, context),
        time: waitedFor(pending.requested_at, context),
      })
    : approvedLine(row.last_change, context);
  return (
    <div className="flex shrink grow-0 basis-approval-why flex-col gap-stack-text text-secondary max-tablet:grow max-tablet:basis-full">
      <span className="text-label tracking-label text-text-muted">{label}</span>
      <span className="tabular-nums">{line}</span>
    </div>
  );
}
// A list card's "Last change" block (J11 §4 item 5), in E7's "Why it waits" place: who approved it, or who proposed the waiting one.
