import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import type { RowView } from "../lib/run-list-view";
import type { RunsWords } from "../lib/runs-words";
import type { MoreState, RunList } from "../store/runs-store";
import { RunsCards } from "./runs-cards";
import { RunsEmpty } from "./runs-empty";
import { RunsFooter } from "./runs-footer";
import { RunsSkeleton } from "./runs-skeleton";
import { RunsTable } from "./runs-table";

export type RunsBodyProps = {
  workspaceId: string;
  words: RunsWords;
  access: AccessWords;
  resource: Resource<RunList>;
  rows: readonly RowView[];
  more: MoreState;
  filtered: boolean;
  onClear: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export function RunsBody(props: RunsBodyProps) {
  const { workspaceId, words, access, resource, rows, more } = props;
  if (resource.status === "error") {
    return (
      <PartError
        className="m-4 mt-0 panel-backdrop-none"
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!resource.data) return <RunsSkeleton />;
  if (resource.status === "empty") {
    const { filtered, onClear } = props;
    const list = resource.data;
    return <RunsEmpty {...{ workspaceId, words, filtered, list, onClear }} />;
  }
  return (
    <>
      <RunsTable rows={rows} words={words} />
      <RunsCards rows={rows} words={words} />
      <RunsFooter
        words={words}
        shown={rows.length}
        hasMore={Boolean(resource.data.nextCursor)}
        loading={more.status === "loading"}
        onMore={props.onMore}
      />
    </>
  );
}
// The frame's body under E1's toolbar (E1 §8): rows loading, the error with Retry, an empty list, or the table, the cards and the footer.
