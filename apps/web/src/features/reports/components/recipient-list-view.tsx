"use client";

import type { ListViewControls } from "../hooks/use-recipient-list-view";
import { lastChangedLine, type LineContext } from "../lib/recipient-list-lines";
import type { ListChange } from "../schemas/recipient-list-admin-schema";
import type { ListView } from "../store/recipient-list-detail-store";
import { RecipientListChangePanel } from "./recipient-list-change-panel";
import { RecipientListClosed } from "./recipient-list-closed";
import { RecipientListMembers } from "./recipient-list-members";
import { RecipientListUsedBy } from "./recipient-list-used-by";

type RecipientListViewProps = {
  workspaceId: string;
  data: ListView;
  view: ListViewControls;
  closedId: string | null;
  context: LineContext;
  busy: "approve" | "withdraw" | null;
  onApprove: (change: ListChange) => void;
  onReject: (change: ListChange) => void;
  onWithdraw: (change: ListChange) => void;
};

export function RecipientListView(props: RecipientListViewProps) {
  const { data, closedId, context, view, workspaceId } = props;
  const { detail } = data;
  const change = detail.change;
  const words = context.words.drawer;
  return (
    <div className="flex flex-col gap-4">
      {closedId && closedId !== change?.id ? (
        <RecipientListClosed
          workspaceId={workspaceId}
          changeId={closedId}
          context={context}
        />
      ) : null}
      {change ? (
        <RecipientListChangePanel
          change={change}
          context={context}
          busy={props.busy}
          onApprove={() => props.onApprove(change)}
          onReject={() => props.onReject(change)}
          onWithdraw={() => props.onWithdraw(change)}
        />
      ) : null}
      <RecipientListMembers
        listName={detail.name}
        count={detail.member_count}
        members={data.members}
        hasMore={data.nextCursor !== null}
        loadingMore={view.more.status === "loading"}
        context={context}
        onShowMore={view.showMore}
      />
      <RecipientListUsedBy
        workspaceId={workspaceId}
        uses={detail.used_by}
        words={words}
      />
      {detail.last_change ? (
        <section className="flex flex-col gap-1">
          <h3 className="text-label tracking-label text-text-muted">
            {words.lastChange}
          </h3>
          <p className="text-secondary text-text-muted tabular-nums">
            {lastChangedLine(detail.last_change, context)}
          </p>
        </section>
      ) : null}
    </div>
  );
}
// The drawer's body for one list (J11 §4 item 6): a decided change's line, the waiting change, members, what uses it, its last change.
