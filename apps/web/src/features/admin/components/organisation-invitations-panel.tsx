"use client";

import { useRef } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { PartError } from "@/components/feedback/part-error";
import { fillTemplate } from "@/lib/format";

import { useShowMore } from "../hooks/use-show-more";
import type { UsersList } from "../hooks/use-users-lists";
import type { UsersPageWords } from "../lib/users-words";
import type { OrganisationInvitation } from "../schemas/users-schema";
import type { InvitationActionHandler } from "./invitation-row-actions";
import { OrganisationInvitationCards } from "./organisation-invitation-cards";
import { OrganisationInvitationsTable } from "./organisation-invitations-table";
import { ShowMore } from "./show-more";
import { UsersSkeleton } from "./users-skeleton";

type OrganisationInvitationsPanelProps = {
  words: UsersPageWords;
  access: AccessWords;
  list: UsersList<OrganisationInvitation>;
  organisation: string;
  zone: string;
  busy: readonly string[];
  onAction: InvitationActionHandler;
  onInvite: (trigger: HTMLElement | null) => void;
};

export function OrganisationInvitationsPanel(
  props: OrganisationInvitationsPanelProps,
) {
  const { words, access, list, onInvite } = props;
  const text = words.invitations;
  const box = useRef<HTMLDivElement>(null);
  const { loaded, showMore } = useShowMore(list, text.loaded, box);
  const { resource } = list;
  if (resource.status === "idle" || resource.status === "loading") {
    return <UsersSkeleton label={text.loading} />;
  }
  if (resource.status === "error") {
    const { error } = resource;
    const title = text.errorTitle;
    return <PartError {...{ title, error, access }} onRetry={list.retry} />;
  }
  if (resource.status === "empty") {
    return (
      <div ref={box}>
        <EmptyState
          title={text.empty.title}
          description={text.empty.line}
          actionLabel={text.empty.action}
          onAction={() =>
            onInvite(box.current?.querySelector("button") ?? null)
          }
        />
      </div>
    );
  }
  const items = resource.data?.items ?? [];
  const shown =
    Boolean(resource.data?.nextCursor) || list.more.status === "error";
  const moreWords = {
    show: words.showMore,
    failed: text.moreFailed,
    loaded: text.loaded,
  };
  const footer = shown ? (
    <ShowMore
      words={moreWords}
      access={access}
      more={list.more}
      onMore={showMore}
    />
  ) : null;
  const view = { ...props, items, footer };
  const caption = fillTemplate(text.caption, {
    organisation: props.organisation,
  });
  return (
    <div ref={box} tabIndex={-1} className="flex flex-col gap-3 outline-none">
      <span role="status" className="sr-only">
        {loaded}
      </span>
      <OrganisationInvitationsTable {...view} caption={caption} />
      <OrganisationInvitationCards {...view} />
    </div>
  );
}
// J3's Invitations panel by state (J3 §8): skeleton rows, the error with Retry, the empty state, or the table, cards and "Show more".
