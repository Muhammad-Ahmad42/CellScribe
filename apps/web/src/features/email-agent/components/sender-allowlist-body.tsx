"use client";

import { EmptyState } from "@/components/feedback/empty-state";
import { Skeleton } from "@/components/ui/skeleton";

import type { useSenderAllowlistRead } from "../hooks/use-agent-settings-reads";
import { useSenderList } from "../hooks/use-sender-list";
import type { AgentSettingsWords } from "../lib/agent-settings-words";
import { focusAfterRemoving, focusPatternField } from "../lib/sender-focus";
import { senderRowView } from "../lib/sender-row-view";
import { SenderRows } from "./sender-rows";

type SenderAllowlistBodyProps = {
  words: AgentSettingsWords;
  read: ReturnType<typeof useSenderAllowlistRead>;
  workspaceId: string;
  zone: string;
  allowed: boolean;
  reason?: string;
};

const SKELETON_ROWS = [0, 1, 2, 3, 4];

export function SenderAllowlistBody(props: SenderAllowlistBodyProps) {
  const { words, read, workspaceId, zone } = props;
  const text = words.senders;
  const data = read.resource.data;
  const items = data?.items ?? [];
  const list = useSenderList({
    store: read.store,
    workspaceId,
    words: text,
    focusAfter: (entry) => focusAfterRemoving(items, entry),
  });
  if (!data) {
    return (
      <div className="flex flex-col gap-2">
        {SKELETON_ROWS.map((row) => (
          <Skeleton key={row} className="h-table-row" />
        ))}
      </div>
    );
  }
  if (!items.length) {
    return (
      <EmptyState
        title={text.emptyTitle}
        description={text.emptyLine}
        actionLabel={text.emptyAction}
        onAction={focusPatternField}
      />
    );
  }
  const rows = items.map((entry) => senderRowView(entry, text, zone));
  return (
    <SenderRows
      {...props}
      words={text}
      rows={rows}
      list={list}
      hasMore={Boolean(data.nextCursor)}
    />
  );
}
// The allowlist's body (J10 §8): five skeleton rows, the Empty form with Add a sender, or the rows with their footer.
