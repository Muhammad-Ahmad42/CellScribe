"use client";

import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import type { RejectWords } from "@/lib/approvals";

import { useProposalDecision } from "../hooks/use-proposal-decision";
import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";
import type { ProposalStore } from "../store/change-proposals-store";
import { ChangeProposalCards } from "./change-proposal-cards";
import { ProposalDecisionCard } from "./proposal-decision-card";
import { ProposalHeader } from "./proposal-header";

type ChangeProposalViewProps = {
  workspaceId: string;
  proposal: ChangeProposal;
  store: ProposalStore;
  from: string | null;
  zone: string;
  words: ProposalWords;
  reject: RejectWords;
};

export function ChangeProposalView(props: ChangeProposalViewProps) {
  const { workspaceId, proposal, store, from, zone, words } = props;
  const flow = useProposalDecision({ workspaceId, proposal, store, words });
  const { banners } = words;
  return (
    <div className="flex flex-col gap-4 max-tablet:pb-[calc(var(--spacing-bottombar)*2)]">
      <ProposalHeader {...{ workspaceId, proposal, from, zone, words }} />
      {flow.conflict ? (
        <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
          {banners.conflict}
        </Banner>
      ) : null}
      {proposal.partial ? (
        <Banner tone="warning" icon={triangleAlertGlyph}>
          <strong>{banners.partialLead}</strong> {banners.partial}
        </Banner>
      ) : null}
      <div className="grid grid-cols-1 items-start gap-4 desktop:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ChangeProposalCards {...{ workspaceId, proposal, zone, words }} />
        <div className="max-desktop:order-first">
          <ProposalDecisionCard
            {...{ proposal, flow, zone, words }}
            reject={props.reject}
          />
        </div>
      </div>
      <p role="status" className="sr-only">
        {flow.announced}
      </p>
    </div>
  );
}
// D14's body (D14 §4, §10): header and banners, the three cards beside the decision card, which leads below 1280, and the live line.
