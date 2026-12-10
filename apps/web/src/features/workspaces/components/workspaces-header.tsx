"use client";

import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { ActionButton } from "@/components/ui/action-button";

import type { OrganisationWorkspacesWords } from "../lib/organisation-workspaces-words";

type WorkspacesHeaderProps = {
  words: OrganisationWorkspacesWords;
  msp: boolean;
  createHref: string;
  canCreate: boolean;
};

export function WorkspacesHeader(props: WorkspacesHeaderProps) {
  const { words, msp, createHref, canCreate } = props;
  return (
    <PageHeader
      title={words.title}
      description={msp ? words.lineMsp : words.lineOperator}
      metaFigures="proportional"
      className="max-tablet:[&>div:last-child]:w-full"
      actions={
        <ActionButton
          kind="primary"
          asChild
          allowed={canCreate}
          reason={words.createReason}
          className="max-tablet:w-full"
        >
          <Link href={createHref}>{words.create}</Link>
        </ActionButton>
      }
    />
  );
}
// I1's header (I1 §4): the title, the line for an operator or an MSP, and "Create a workspace", at full width on a phone.
