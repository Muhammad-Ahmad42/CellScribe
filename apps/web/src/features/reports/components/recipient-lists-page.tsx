"use client";

import Link from "next/link";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { chevronLeftGlyph } from "@/components/ui/icons";
import type { RejectWords } from "@/lib/approvals";
import { hrefFor } from "@/lib/navigation";

import { useRecipientListsPage } from "../hooks/use-recipient-lists-page";
import type { RecipientListWords } from "../lib/recipient-list-words";
import { RecipientListBanner } from "./recipient-list-banner";
import { RecipientListDrawerSlot } from "./recipient-list-drawer-slot";
import { RecipientListsBody } from "./recipient-lists-body";

export type RecipientListsPageProps = {
  workspaceId: string;
  words: RecipientListWords;
  reject: RejectWords;
  access: AccessWords;
};

export function RecipientListsPage(props: RecipientListsPageProps) {
  const { workspaceId, words, access } = props;
  const page = useRecipientListsPage(workspaceId, words);
  const { query, index, context } = page;
  const { error, data } = index.resource;
  if (showsInPlace(error)) {
    return (
      <FailedInPlace
        workspaceId={workspaceId}
        page={words.title}
        error={error}
        access={access}
      />
    );
  }
  const withheld = data?.withheld.find((each) => each.action === "create");
  const allowed = !withheld && page.canManage;
  const create = () => page.setCreating(true);
  const crumbs = query.fromApprovals ? (
    <Button asChild kind="tertiary" size="sm" className="self-start">
      <Link href={hrefFor("approvals.queue", { workspaceId })}>
        <Icon glyph={chevronLeftGlyph} />
        {words.backToApprovals}
      </Link>
    </Button>
  ) : undefined;
  return (
    <div className="flex min-w-0 flex-col gap-page-region">
      <PageHeader
        title={words.title}
        description={words.line}
        crumbs={crumbs}
        actions={
          <ActionButton
            kind="primary"
            allowed={allowed}
            reason={withheld?.reason}
            onClick={create}
          >
            {words.create}
          </ActionButton>
        }
      />
      {data ? (
        <RecipientListBanner
          rows={page.rows}
          canManage={page.canManage}
          context={context}
          onOpen={query.open}
        />
      ) : null}
      <RecipientListsBody
        index={index}
        rows={page.rows}
        context={context}
        access={access}
        createAction={
          allowed ? { label: words.create, onAction: create } : null
        }
        onOpen={query.open}
      />
      <RecipientListDrawerSlot
        workspaceId={workspaceId}
        listId={query.listId}
        changeId={query.listId ? null : query.changeId}
        creating={page.creating}
        showKind={page.externalOn}
        context={context}
        reject={props.reject}
        access={access}
        create={index.create}
        onChanged={() => void index.refresh()}
        onCreated={page.created}
        onClose={page.close}
      />
    </div>
  );
}
// J11 Recipient lists (J11 §4): the header with "Create a list", the banner slot, the lists, and the drawer for a list or the form.
