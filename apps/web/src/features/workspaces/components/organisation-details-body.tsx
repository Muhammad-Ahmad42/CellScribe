"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import { useOrganisation } from "../hooks/use-organisation";
import type { OrganisationWords } from "../lib/organisation-words";
import type { SetupCommonWords } from "../lib/setup-words";
import { LoadFailure } from "./load-failure";
import { OrganisationDetailsCard } from "./organisation-details-card";
import { SetupSkeleton } from "./setup-skeleton";

export type OrganisationDetailsBodyProps = {
  organisationId: string;
  page: string;
  words: OrganisationWords;
  common: SetupCommonWords;
  access: AccessWords;
  fromSettings: boolean;
};

export function OrganisationDetailsBody(props: OrganisationDetailsBodyProps) {
  const { organisationId, page, words, common, access, fromSettings } = props;
  const { store, resource, retry } = useOrganisation(organisationId);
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
      <SetupSkeleton label={words.loading} kind="form" fields={3} />
    );
  }
  return (
    <OrganisationDetailsCard
      organisationId={organisationId}
      organisation={resource.data}
      store={store}
      words={words}
      common={common}
      fromSettings={fromSettings}
    />
  );
}
// B2's data states (B2 §8): its loading card, its error or Access denied, and the card once the organisation is read.
