import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import type { DocumentView } from "../lib/knowledge-view";
import type { KnowledgeWords } from "../lib/knowledge-words";
import type {
  KnowledgeList,
  KnowledgeMoreState,
} from "../store/knowledge-list-store";
import { KnowledgeCards } from "./knowledge-cards";
import { KnowledgeEmpty } from "./knowledge-empty";
import { KnowledgeFooter } from "./knowledge-footer";
import { KnowledgeSkeleton } from "./knowledge-skeleton";
import { KnowledgeTable } from "./knowledge-table";

export type KnowledgeBodyProps = {
  workspaceId: string;
  words: KnowledgeWords;
  access: AccessWords;
  resource: Resource<KnowledgeList>;
  rows: readonly DocumentView[];
  more: KnowledgeMoreState;
  q: string;
  reason: string;
  onClear: () => void;
  onAdd: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export function KnowledgeBody(props: KnowledgeBodyProps) {
  const { workspaceId, words, access, resource, rows, more, q } = props;
  if (resource.status === "error") {
    const title = q ? words.search.failed : words.error;
    return (
      <PartError
        className="m-4 mt-0 panel-backdrop-none"
        title={title}
        error={resource.error}
        access={access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!resource.data) return <KnowledgeSkeleton />;
  if (resource.status === "empty") {
    const { reason, onClear, onAdd } = props;
    return <KnowledgeEmpty {...{ words, q, reason, onClear, onAdd }} />;
  }
  return (
    <>
      <KnowledgeTable {...{ workspaceId, rows, words, access }} />
      <KnowledgeCards {...{ workspaceId, rows, words, access }} />
      <KnowledgeFooter
        words={words.foot}
        shown={rows.length}
        hasMore={Boolean(resource.data.next_cursor)}
        loading={more.status === "loading"}
        failed={more.status === "error"}
        onMore={props.onMore}
      />
    </>
  );
}
// The frame's body (D12 §8): rows loading, the error with Retry, an empty or no-match state, or the table, the cards and the footer.
