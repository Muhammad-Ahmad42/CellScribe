"use client";

import { useRef } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { PartError } from "@/components/feedback/part-error";
import { fillTemplate } from "@/lib/format";

import { useShowMore } from "../hooks/use-show-more";
import type { useWorkspaceInvitations } from "../hooks/use-workspace-invitations";
import type { PageWords } from "../lib/page-words";
import { InvitationCards } from "./invitation-cards";
import { InvitationTable } from "./invitation-table";
import { InvitationsSkeleton } from "./invitations-skeleton";
import { ShowMore } from "./show-more";

type InvitationsPanelProps = {
  words: PageWords;
  access: AccessWords;
  read: ReturnType<typeof useWorkspaceInvitations>;
  onInvite: (trigger: HTMLElement | null) => void;
};

export function InvitationsPanel(props: InvitationsPanelProps) {
  const { words, access, read, onInvite } = props;
  const list = useRef<HTMLDivElement>(null);
  const { resource, workspaceName, zone } = read;
  const { loaded, showMore } = useShowMore(read, words.more.loaded, list);
  if (resource.status === "idle" || resource.status === "loading") {
    return <InvitationsSkeleton label={words.loading} />;
  }
  if (resource.status === "error") {
    return (
      <PartError
        title={words.errorTitle}
        error={resource.error}
        access={access}
        onRetry={read.retry}
      />
    );
  }
  if (resource.status === "empty") {
    return (
      <div ref={list}>
        <EmptyState
          title={words.empty.title}
          description={fillTemplate(words.empty.line, {
            workspace: workspaceName,
          })}
          actionLabel={words.empty.action}
          onAction={() =>
            onInvite(list.current?.querySelector("button") ?? null)
          }
        />
      </div>
    );
  }
  const items = resource.data?.items ?? [];
  const caption = fillTemplate(words.caption, { workspace: workspaceName });
  const hasMore = Boolean(resource.data?.nextCursor);
  const shown = hasMore || read.more.status === "error";
  const more = shown ? (
    <ShowMore
      words={words.more}
      access={access}
      more={read.more}
      onMore={showMore}
    />
  ) : null;
  return (
    <div ref={list} tabIndex={-1} className="flex flex-col gap-3 outline-none">
      <span role="status" className="sr-only">
        {loaded}
      </span>
      <InvitationTable {...{ words, caption, items, zone }} footer={more} />
      <InvitationCards {...{ words, items, zone }} footer={more} />
    </div>
  );
}
// B6's table card by state (B6 §8): skeleton rows, the error with Retry, the empty state, or the table, the cards and "Show more".
