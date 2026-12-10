"use client";

import { parseAsString, useQueryState } from "nuqs";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import type { RejectWords } from "@/lib/approvals";
import { displayName, fillTemplate } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame";
import { useWorkspace } from "@/lib/session";

import { useChangeProposal } from "../hooks/use-change-proposal";
import type { ProposalWords } from "../lib/change-proposal-words";
import { ChangeProposalSkeleton } from "./change-proposal-skeleton";
import { ChangeProposalView } from "./change-proposal-view";

export type ChangeProposalReadProps = {
  workspaceId: string;
  proposalId: string;
  page: string;
  words: ProposalWords;
  reject: RejectWords;
  access: AccessWords;
};

export function ChangeProposalRead(props: ChangeProposalReadProps) {
  const { workspaceId, proposalId, page, words, access } = props;
  const read = useChangeProposal(workspaceId, proposalId);
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const [from] = useQueryState("from", parseAsString);
  const { resource } = read;
  const proposal = resource.data;
  useDocumentTitle(
    proposal &&
      fillTemplate(words.documentTitle, {
        summary: displayName(proposal.summary),
      }),
  );
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return <FailedInPlace {...{ workspaceId, error, access }} />;
  }
  if (!proposal && resource.status === "error") {
    return (
      <>
        <h1 className="sr-only">{page}</h1>
        <PartError
          title={words.error}
          error={resource.error}
          access={access}
          onRetry={read.retry}
        />
      </>
    );
  }
  if (!proposal) return <ChangeProposalSkeleton label={words.loading} />;
  return (
    <ChangeProposalView
      {...{ workspaceId, proposal, from, zone, words }}
      store={read.store}
      reject={props.reject}
    />
  );
}
// D14's read (D14 §8): A9 or A8 in place for 404 and 403, the page's error with Retry, the skeleton, then the proposal.
