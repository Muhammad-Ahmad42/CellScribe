"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { PartError } from "@/components/feedback/part-error";
import { useMe } from "@/lib/session";

import { useApprovalList } from "../hooks/use-approval-list";
import type { ApprovalWords } from "../lib/approval-words";
import { APPROVALS_PAGE_SIZE } from "../lib/list-sizes";
import { DecidedTodayCards } from "./decided-today-cards";
import { DecidedTodayTable } from "./decided-today-table";
import { ShowMore } from "./show-more";
import { WaitingForOthersCards } from "./waiting-for-others-cards";
import { WaitingForOthersTable } from "./waiting-for-others-table";

type TablePanelProps = {
  view: "waiting_for_others" | "decided_today";
  words: ApprovalWords;
  access: AccessWords;
  zone: string;
  zoneName: string;
  now: number;
};

export function TablePanel(props: TablePanelProps) {
  const { view, words, access } = props;
  const list = useApprovalList({
    view,
    type: null,
    limit: APPROVALS_PAGE_SIZE,
  });
  const userId = useMe()?.user.id ?? null;
  const others = view === "waiting_for_others";
  const label = others ? words.tabs.waitingForOthers : words.tabs.decidedToday;
  const { resource } = list;
  if (resource.status === "idle" || resource.status === "loading") {
    return <LoadingState label={words.states.loading} />;
  }
  if (resource.status === "error") {
    return (
      <PartError
        title={words.states.errorTitle}
        error={resource.error}
        access={access}
        onRetry={list.retry}
      />
    );
  }
  if (resource.status === "empty") {
    const { states } = words;
    return others ? (
      <EmptyState
        title={states.othersEmptyTitle}
        description={states.othersEmptyLine}
      />
    ) : (
      <EmptyState
        title={states.decidedEmptyTitle}
        description={states.decidedEmptyLine}
      />
    );
  }
  const items = resource.data?.items ?? [];
  const shared = { ...props, items, label, userId };
  return (
    <div className="flex flex-col gap-3">
      {others ? (
        <WaitingForOthersTable {...shared} />
      ) : (
        <DecidedTodayTable {...shared} />
      )}
      {others ? (
        <WaitingForOthersCards {...shared} />
      ) : (
        <DecidedTodayCards {...shared} />
      )}
      <ShowMore
        words={words}
        access={access}
        more={list.more}
        hasMore={Boolean(resource.data?.nextCursor)}
        onMore={list.showMore}
      />
    </div>
  );
}
// E7's table tabs (E7 §4.1, §8): Waiting for others or Decided today as a table, cards on phones, with loading, error and empty states.
