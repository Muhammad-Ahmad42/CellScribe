"use client";

import { useRecipientListChange } from "../hooks/use-recipient-list-change";
import { RecipientListDrawerFailure } from "./recipient-list-drawer-failure";
import { RecipientListDrawerSkeleton } from "./recipient-list-drawer-skeleton";
import {
  RecipientListOpen,
  type RecipientListOpenProps,
} from "./recipient-list-open";
import { RecipientListShell } from "./recipient-list-shell";

type RecipientListByChangeProps = Omit<
  RecipientListOpenProps,
  "listId" | "closedId"
> & {
  changeId: string;
};

export function RecipientListByChange(props: RecipientListByChangeProps) {
  const { workspaceId, changeId, context } = props;
  const { resource, retry } = useRecipientListChange(workspaceId, changeId);
  const change = resource.data;
  if (change) {
    const closedId = change.state === "pending" ? null : change.id;
    return (
      <RecipientListOpen
        {...props}
        listId={change.list_id}
        closedId={closedId}
      />
    );
  }
  const { drawer } = context.words;
  return (
    <RecipientListShell
      title={drawer.loading}
      closeLabel={drawer.close}
      onClose={props.onClose}
    >
      {resource.status === "error" ? (
        <RecipientListDrawerFailure
          error={resource.error}
          change
          words={drawer}
          access={props.access}
          onRetry={retry}
          onShowLists={props.onClose}
        />
      ) : (
        <RecipientListDrawerSkeleton label={drawer.loading} />
      )}
    </RecipientListShell>
  );
}
// The drawer opened by ?change= (J11 §1, §8): the change read first, then its list with a decided change's line, or Change not found.
