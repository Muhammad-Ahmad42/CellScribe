"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import type { MembershipsRead } from "../hooks/use-memberships";
import type { RowEvents, RowView } from "../lib/access-row-view";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import { AccessEmpty } from "./access-empty";
import { AccessShowMore } from "./access-show-more";
import { MembershipTable } from "./membership-table";
import { WorkspaceAccessSkeleton } from "./workspace-access-skeleton";

type WorkspaceAccessPanelProps = {
  words: WorkspaceAccessWords;
  access: AccessWords;
  read: MembershipsRead;
  caption: string;
  views: readonly RowView[];
  events: RowEvents;
  zone: string;
  organisation: string;
  workspace: string | null;
  onAdd: (trigger: HTMLElement) => void;
  onShowAll: () => void;
  onMore: () => void;
};

export function WorkspaceAccessPanel(props: WorkspaceAccessPanelProps) {
  const { words, access, read, caption, views, events, zone } = props;
  const { resource, more } = read;
  if (resource.status === "idle" || resource.status === "loading") {
    return <WorkspaceAccessSkeleton label={words.page.loading} />;
  }
  if (resource.status === "error") {
    return (
      <PartError
        title={words.page.errorTitle}
        error={resource.error}
        access={access}
        onRetry={read.retry}
      />
    );
  }
  if (resource.status === "empty") {
    const { organisation, workspace, onAdd, onShowAll } = props;
    const empty = { organisation, workspace, onAdd, onShowAll };
    return <AccessEmpty words={words.empty} {...empty} />;
  }
  const shown = Boolean(resource.data?.nextCursor) || more.status === "error";
  const footer = shown ? (
    <AccessShowMore
      words={words.more}
      access={access}
      more={more}
      onMore={props.onMore}
    />
  ) : null;
  return (
    <MembershipTable
      words={words.table}
      {...{ caption, views, events, zone, footer }}
    />
  );
}
// I2's table card by state (I2 §8): skeleton rows, the error with Retry, an empty state, or the table, the cards and "Show more".
