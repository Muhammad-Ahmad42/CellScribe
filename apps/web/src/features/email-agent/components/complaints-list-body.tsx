import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { PartError } from "@/components/feedback/part-error";
import { Button } from "@/components/ui/button";
import { chevronDownGlyph } from "@/components/ui/icons";
import type { Resource } from "@/lib/store";

import type { ComplaintWords } from "../lib/complaints-words";
import type { ComplaintList, MoreState } from "../store/complaints-store";
import { ComplaintCard } from "./complaint-card";
import { ComplaintsSkeleton } from "./complaints-skeleton";

type ComplaintsListBodyProps = {
  words: ComplaintWords;
  access: AccessWords;
  workspaceId: string;
  zone: string;
  now: number;
  userId: string | null;
  resource: Resource<ComplaintList>;
  more: MoreState;
  onRetry: () => void;
  onMore: () => void;
};

export function ComplaintsListBody(props: ComplaintsListBodyProps) {
  const { words, access, resource, more } = props;
  if (resource.status === "error") {
    return (
      <PartError
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={props.onRetry}
      />
    );
  }
  const list = resource.data;
  if (!list) return <ComplaintsSkeleton />;
  if (resource.status === "empty") {
    const assigned = list.scope === "assigned";
    const { empty } = words;
    return (
      <EmptyState
        title={assigned ? empty.assignedTitle : empty.allTitle}
        description={assigned ? empty.assignedLine : empty.allLine}
      />
    );
  }
  return (
    <>
      {list.items.map((item) => (
        <ComplaintCard
          key={item.id}
          item={item}
          words={words}
          workspaceId={props.workspaceId}
          zone={props.zone}
          now={props.now}
          userId={props.userId}
        />
      ))}
      {list.nextCursor ? (
        <Button
          kind="tertiary"
          size="sm"
          className="self-start"
          loading={more.status === "loading"}
          trailingIcon={chevronDownGlyph}
          onClick={props.onMore}
        >
          {words.more}
        </Button>
      ) : null}
    </>
  );
}
// The list's body (F8 §4.1, §8): its error with Retry, three cards loading, an empty state for its scope, or the cards and "Show more".
