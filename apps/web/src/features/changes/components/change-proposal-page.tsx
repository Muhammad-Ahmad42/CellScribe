"use client";

import { InPlace } from "@/components/feedback/in-place";

import {
  ChangeProposalRead,
  type ChangeProposalReadProps,
} from "./change-proposal-read";

export type ChangeProposalPageProps = ChangeProposalReadProps;

const PROPOSAL_ID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ChangeProposalPage(props: ChangeProposalPageProps) {
  const { workspaceId, proposalId, access } = props;
  if (!PROPOSAL_ID.test(proposalId)) {
    return <InPlace missing words={access} scope={{ workspaceId }} />;
  }
  return <ChangeProposalRead key={proposalId} {...props} />;
}
// D14, Change proposal (D14 §1 to §13): a proposal ID read in place of the route, or Page not found (A9) for anything else.
