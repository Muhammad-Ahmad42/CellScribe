"use client";

import Link from "next/link";

import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { PageHeader } from "@/components/layout/page-header";
import { displayName, fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";

import { atValues } from "../lib/change-proposal-text";
import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";
import { ProposalStatusPill } from "./proposal-status-pill";

type ProposalHeaderProps = {
  workspaceId: string;
  proposal: ChangeProposal;
  from: string | null;
  zone: string;
  words: ProposalWords;
};

export function ProposalHeader(props: ProposalHeaderProps) {
  const { workspaceId, proposal, from, zone, words } = props;
  const queue = from === "approvals";
  const back = {
    label: queue ? words.approvals : words.advisor,
    href: hrefFor(queue ? "approvals.queue" : "changes.energySavings", {
      workspaceId,
    }),
  };
  const crumbs = (
    <Breadcrumbs
      label={words.crumbs}
      items={[back, { label: words.current }]}
      link={Link}
    />
  );
  return (
    <PageHeader
      crumbs={crumbs}
      title={displayName(proposal.summary)}
      marksGap="wide"
      marks={<ProposalStatusPill proposal={proposal} words={words} ground />}
      description={fillTemplate(words.meta, {
        writer: displayName(proposal.written_by),
        ...atValues(proposal.created_at, zone),
      })}
    />
  );
}
// D14's header (D14 §4, §8): crumbs back to E7 or D13 by ?from=, the summary, the status pill and who wrote it when.
