"use client";

import type { RefObject } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate } from "@/lib/format";

import type { UsersPageWords } from "../lib/users-words";

type UsersHeaderProps = {
  words: UsersPageWords;
  organisation: string;
  inviteRef?: RefObject<HTMLButtonElement | null>;
  onInvite?: (trigger: HTMLElement) => void;
};

export function UsersHeader(props: UsersHeaderProps) {
  const { words, organisation, inviteRef, onInvite } = props;
  return (
    <PageHeader
      title={words.title}
      description={
        organisation ? (
          fillTemplate(words.line, { organisation })
        ) : (
          <Skeleton className="h-3 w-3/5" />
        )
      }
      className="max-tablet:[&>div:last-child]:w-full"
      actions={
        <Button
          ref={inviteRef}
          kind="primary"
          className="max-tablet:w-full"
          disabled={!onInvite}
          onClick={(event) => onInvite?.(event.currentTarget)}
        >
          {words.invite}
        </Button>
      }
    />
  );
}
// J3's header (J3 §4): "Users", the line naming the organisation, and "Invite people", full width under the line on a phone.
