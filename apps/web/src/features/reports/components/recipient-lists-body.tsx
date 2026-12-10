"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { PartError } from "@/components/feedback/part-error";

import type { LineContext } from "../lib/recipient-list-lines";
import type { ListRow } from "../schemas/recipient-list-admin-schema";
import type { useRecipientListIndex } from "../hooks/use-recipient-list-index";
import { RecipientListCards } from "./recipient-list-cards";
import { RecipientListSkeleton } from "./recipient-list-skeleton";

type RecipientListsBodyProps = {
  index: ReturnType<typeof useRecipientListIndex>;
  rows: ListRow[];
  context: LineContext;
  access: AccessWords;
  createAction: { label: string; onAction: () => void } | null;
  onOpen: (listId: string) => void;
};

export function RecipientListsBody(props: RecipientListsBodyProps) {
  const { index, rows, context, createAction } = props;
  const { words } = context;
  const { status, data, error } = index.resource;
  if (status === "error" && !data) {
    return (
      <PartError
        title={words.errorTitle}
        error={error}
        access={props.access}
        onRetry={index.retry}
      />
    );
  }
  if (!data && status !== "empty")
    return <RecipientListSkeleton label={words.loading} />;
  if (rows.length === 0) {
    const empty = { title: words.empty.title, description: words.empty.line };
    return createAction ? (
      <EmptyState
        {...empty}
        actionLabel={createAction.label}
        onAction={createAction.onAction}
      />
    ) : (
      <EmptyState {...empty} />
    );
  }
  const total =
    (data?.total ?? rows.length) - ((data?.rows.length ?? 0) - rows.length);
  return (
    <RecipientListCards
      rows={rows}
      total={total}
      context={context}
      hasMore={Boolean(data?.nextCursor)}
      loadingMore={index.more.status === "loading"}
      onShowMore={index.showMore}
      onOpen={props.onOpen}
    />
  );
}
// J11's body (J11 §8): the lists, or their skeleton, the empty state with "Create a list", or the error with Retry.
