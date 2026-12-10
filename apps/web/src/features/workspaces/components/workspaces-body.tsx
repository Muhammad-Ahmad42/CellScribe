import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import type { OrganisationWorkspacesWords } from "../lib/organisation-workspaces-words";
import type { WorkspaceRowView } from "../lib/workspace-row-view";
import type {
  WorkspaceList,
  WorkspaceMore,
} from "../store/organisation-workspaces-store";
import { WorkspaceCards } from "./workspace-cards";
import { WorkspaceTable } from "./workspace-table";
import { WorkspacesEmpty } from "./workspaces-empty";
import { WorkspacesFooter } from "./workspaces-footer";
import { WorkspacesSkeleton } from "./workspaces-skeleton";

export type WorkspacesBodyProps = {
  words: OrganisationWorkspacesWords;
  access: PartErrorWords;
  resource: Resource<WorkspaceList>;
  rows: readonly WorkspaceRowView[];
  caption: string;
  emptyLine: string;
  create: { href: string; allowed: boolean };
  more: WorkspaceMore;
  busyId: string | null;
  onRetry: () => void;
  onMore: () => void;
  onAssign: (row: WorkspaceRowView) => void;
};

export function WorkspacesBody(props: WorkspacesBodyProps) {
  const { words, resource, rows, more } = props;
  if (resource.status === "error") {
    return (
      <PartError
        className="m-4 panel-backdrop-none"
        title={words.error}
        error={resource.error}
        access={props.access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!resource.data) return <WorkspacesSkeleton />;
  if (resource.status === "empty") {
    const { emptyLine: line, create } = props;
    return <WorkspacesEmpty {...{ words, line, create }} />;
  }
  const shared = { rows, words, caption: props.caption };
  const acting = { busyId: props.busyId, onAssign: props.onAssign };
  const failure =
    more.status === "error"
      ? { message: words.moreFailed, retry: words.partial.retry }
      : null;
  return (
    <>
      <WorkspaceTable {...shared} {...acting} />
      <WorkspaceCards {...shared} {...acting} />
      {resource.data.nextCursor ? (
        <WorkspacesFooter
          label={words.more}
          loading={more.status === "loading"}
          failure={failure}
          onMore={props.onMore}
        />
      ) : null}
    </>
  );
}
// The body of I1's table card (I1 §8): rows loading, the error with Retry, the empty state, or the table, the cards and "Show more".
