import type { OtherItem, WaitingSession } from "@/lib/sync/queue-schema";
import type { SyncSummary } from "@/lib/sync/sync-schema";

import { queuedState, rowState } from "../lib/sync-view";
import { OtherItemRow } from "./other-item-row";
import { WaitingSessionRow } from "./waiting-session-row";

export type QueueRow =
  { key: string; session: WaitingSession } | { key: string; other: OtherItem };

type SyncRowProps = {
  row: QueueRow;
  summary: SyncSummary;
  onOpen: (item: WaitingSession) => void;
};

export function SyncRow({ row, summary, onOpen }: SyncRowProps) {
  if ("session" in row)
    return (
      <WaitingSessionRow
        item={row.session}
        state={rowState(row.session, summary)}
        onOpen={onOpen}
      />
    );
  return <OtherItemRow item={row.other} state={queuedState(summary)} />;
}
// One row of K8's waiting list: a session, or a small item such as a finished visit.
