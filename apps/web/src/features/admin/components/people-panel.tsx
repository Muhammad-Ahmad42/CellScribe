"use client";

import { useRef } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { fillTemplate } from "@/lib/format";

import { useShowMore } from "../hooks/use-show-more";
import type { UsersList } from "../hooks/use-users-lists";
import type { UsersPageWords } from "../lib/users-words";
import type { OrganisationUser } from "../schemas/users-schema";
import { PeopleTable } from "./people-table";
import { PersonCards } from "./person-cards";
import type { PersonActionHandler } from "./person-actions";
import { ShowMore } from "./show-more";
import { UsersSkeleton } from "./users-skeleton";

type PeoplePanelProps = {
  words: UsersPageWords;
  access: AccessWords;
  list: UsersList<OrganisationUser>;
  organisation: string;
  meId: string | null;
  zone: string;
  busy: readonly string[];
  onAction: PersonActionHandler;
};

export function PeoplePanel(props: PeoplePanelProps) {
  const { words, access, list } = props;
  const text = words.people;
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
  return (
    <div ref={box} tabIndex={-1} className="flex flex-col gap-3 outline-none">
      <span role="status" className="sr-only">
        {loaded}
      </span>
      <PeopleTable
        {...view}
        caption={fillTemplate(text.caption, {
          organisation: props.organisation,
        })}
      />
      <PersonCards {...view} />
    </div>
  );
}
// J3's People panel by state (J3 §8): skeleton rows, the error with Retry, or the table, the phone cards and "Show more".
