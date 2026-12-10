"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { RefObject } from "react";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import type { PageWords } from "../lib/page-words";

const PHONE_ACTIONS = "max-tablet:[&>div:last-child>div:last-child]:w-full";

type InvitationsHeaderProps = {
  words: PageWords;
  workspaceId: string | null;
  workspaceName: string;
  waiting: boolean;
  backReason: string | null;
  inviteRef: RefObject<HTMLButtonElement | null>;
  onInvite: (trigger: HTMLElement) => void;
};

export function InvitationsHeader(props: InvitationsHeaderProps) {
  const { words, workspaceId, workspaceName, waiting, backReason } = props;
  const { inviteRef } = props;
  const router = useRouter();
  const setup = workspaceId
    ? hrefFor("setup.checklist", { workspaceId })
    : undefined;
  const crumbs = (
    <Breadcrumbs
      label={words.crumbs}
      items={[{ label: words.crumbSetup, href: setup }, { label: words.title }]}
      link={Link}
    />
  );
  return (
    <PageHeader
      crumbs={crumbs}
      title={words.title}
      description={
        waiting ? (
          <Skeleton className="h-3 w-3/5" />
        ) : (
          fillTemplate(words.line, { workspace: workspaceName })
        )
      }
      className={PHONE_ACTIONS}
      actions={
        <div className="flex flex-wrap items-center gap-2 max-tablet:w-full max-tablet:flex-col-reverse *:max-tablet:w-full">
          <ActionButton
            allowed={backReason === null}
            reason={backReason}
            onClick={() => setup && router.push(setup)}
          >
            {words.back}
          </ActionButton>
          <Button
            ref={inviteRef}
            kind="primary"
            onClick={(event) => props.onInvite(event.currentTarget)}
          >
            {words.invite}
          </Button>
        </div>
      }
    />
  );
}
// B6's header (B6 §4): crumbs, title and meta line, "Back to setup" then "Invite people"; on a phone the primary comes first.
