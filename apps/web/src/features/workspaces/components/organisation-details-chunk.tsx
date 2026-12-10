"use client";

import { createChunk } from "@/lib/chunks";

import { LoadedPart } from "./loaded-part";
import type { OrganisationDetailsBodyProps } from "./organisation-details-body";

const screen = createChunk<OrganisationDetailsBodyProps>(async () => {
  const { OrganisationDetailsScreen } =
    await import("./organisation-details-screen");
  return OrganisationDetailsScreen;
});

export function OrganisationDetailsChunk(props: OrganisationDetailsBodyProps) {
  return (
    <LoadedPart
      chunk={screen}
      props={props}
      failed={props.words.errorTitle}
      access={props.access}
    />
  );
}
// B2 in its own chunk (P147, B64): the frame imports this entry on every page, so a failed chunk shows its error with Retry.
