import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import type { JobsWords } from "../lib/jobs-words";
import type { JobRowView } from "../lib/jobs-view";
import type { JobStateFilter } from "../services/jobs-service";
import type { JobList, MoreState } from "../store/jobs-store";
import { JobsCards } from "./jobs-cards";
import { JobsEmpty } from "./jobs-empty";
import { JobsFooter } from "./jobs-footer";
import { JobsRowsSkeleton } from "./jobs-rows-skeleton";
import { JobsTable } from "./jobs-table";

export type JobsBodyProps = {
  words: JobsWords;
  access: AccessWords;
  resource: Resource<JobList>;
  rows: readonly JobRowView[];
  more: MoreState;
  state: JobStateFilter | null;
  pending: readonly string[];
  hintId: string;
  onClear: () => void;
  onRetryRead: () => void;
  onMore: () => void;
  onRetry: (row: JobRowView) => void;
};

export function JobsBody(props: JobsBodyProps) {
  const { words, access, resource, rows, more, state, pending } = props;
  if (resource.status === "error") {
    return (
      <PartError
        nested
        className="m-4 mt-0"
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={props.onRetryRead}
      />
    );
  }
  if (!resource.data) return <JobsRowsSkeleton />;
  if (resource.status === "empty") {
    return <JobsEmpty words={words} state={state} onClear={props.onClear} />;
  }
  const { hintId, onRetry } = props;
  return (
    <>
      <JobsTable {...{ rows, words, pending, hintId, onRetry }} />
      <JobsCards {...{ rows, words, pending, onRetry }} />
      <JobsFooter
        words={words}
        shown={rows.length}
        hasMore={Boolean(resource.data.nextCursor)}
        loading={more.status === "loading"}
        onMore={props.onMore}
      />
    </>
  );
}
// The frame's body under F4's toolbar (F4 §8): rows loading, the error with Retry, an empty list, or the table, the cards and the footer.
