"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import { useOrganisation } from "../hooks/use-organisation";
import type { SetupCommonWords } from "../lib/setup-words";
import type { WorkspaceFormWords } from "../lib/workspace-form-words";
import { CreateWorkspaceCard } from "./create-workspace-card";
import { LoadFailure } from "./load-failure";
import { SetupSkeleton } from "./setup-skeleton";

export type CreateWorkspaceBodyProps = {
  organisationId: string;
  page: string;
  words: WorkspaceFormWords;
  common: SetupCommonWords;
  access: AccessWords;
  fromWorkspaces: boolean;
};

export function CreateWorkspaceBody(props: CreateWorkspaceBodyProps) {
  const { organisationId, page, words, common, access } = props;
  const { resource, retry } = useOrganisation(organisationId);
  if (!resource.data) {
    return resource.status === "error" ? (
      <LoadFailure
        error={resource.error}
        title={words.errorTitle}
        page={page}
        organisationId={organisationId}
        access={access}
        onRetry={retry}
      />
    ) : (
      <SetupSkeleton label={words.loading} kind="form" fields={5} />
    );
  }
  return (
    <CreateWorkspaceCard
      organisationId={organisationId}
      organisation={resource.data}
      words={words}
      common={common}
      fromWorkspaces={props.fromWorkspaces}
    />
  );
}
// B3's data states (B3 §8): its loading card, its error or Access denied, and the card once the organisation is read.
