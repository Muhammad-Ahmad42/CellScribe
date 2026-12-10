"use client";

import {
  OrganisationDetailsBody,
  type OrganisationDetailsBodyProps,
} from "./organisation-details-body";
import { SetupGate } from "./setup-gate";
import { SetupSkeleton } from "./setup-skeleton";

export function OrganisationDetailsScreen(props: OrganisationDetailsBodyProps) {
  const { page, words, access } = props;
  return (
    <SetupGate
      id="onboarding.organisation"
      page={page}
      access={access}
      errorTitle={words.errorTitle}
      skeleton={<SetupSkeleton label={words.loading} kind="form" fields={3} />}
    >
      <OrganisationDetailsBody {...props} />
    </SetupGate>
  );
}
// B2 (B2 §8): the gate with its loading card and error, then A8 or A9 in place, then the organisation details.
