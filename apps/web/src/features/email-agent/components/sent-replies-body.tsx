import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import type { SentRowView } from "../lib/sent-reply-row-view";
import type { SentWords } from "../lib/sent-replies-words";
import type { MoreState, SentList } from "../store/sent-replies-store";
import { SentRepliesEmpty } from "./sent-replies-empty";
import { SentRepliesFooter } from "./sent-replies-footer";
import { SentRepliesSkeleton } from "./sent-replies-skeleton";
import { SentRepliesTable } from "./sent-replies-table";
import { SentReplyCards } from "./sent-reply-cards";

export type SentRepliesBodyProps = {
  workspaceId: string;
  words: SentWords;
  access: AccessWords;
  zone: string;
  resource: Resource<SentList>;
  rows: readonly SentRowView[];
  more: MoreState;
  filtered: boolean;
  onClear: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export function SentRepliesBody(props: SentRepliesBodyProps) {
  const { workspaceId, words, access, resource, rows, more } = props;
  if (resource.status === "error") {
    return (
      <PartError
        nested
        className="m-4 mt-0"
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!resource.data) return <SentRepliesSkeleton />;
  if (resource.status === "empty") {
    const { filtered, onClear } = props;
    return <SentRepliesEmpty {...{ workspaceId, words, filtered, onClear }} />;
  }
  return (
    <>
      <SentRepliesTable {...{ rows, words }} zone={props.zone} />
      <SentReplyCards {...{ rows, words }} />
      <SentRepliesFooter
        words={words}
        shown={rows.length}
        hasMore={Boolean(resource.data.nextCursor)}
        loading={more.status === "loading"}
        onMore={props.onMore}
      />
    </>
  );
}
// The frame's body under F6's toolbar (F6 §8): rows loading, the error with Retry, an empty list, or the table, the cards and the footer.
