"use client";

import { useState } from "react";

import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { infoGlyph } from "@/components/ui/icons";
import type { RejectWords } from "@/lib/approvals";

import type { ProposalDecisionFlow } from "../hooks/use-proposal-decision";
import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";
import { ProposalDecisionActions } from "./proposal-decision-actions";
import { ProposalDecisionLines } from "./proposal-decision-lines";
import { ProposalOutcomeBanner } from "./proposal-outcome-banner";
import { ProposalReject } from "./proposal-reject";
import { ProposalStatusPill } from "./proposal-status-pill";

type ProposalDecisionCardProps = {
  proposal: ChangeProposal;
  flow: ProposalDecisionFlow;
  zone: string;
  words: ProposalWords;
  reject: RejectWords;
};

export function ProposalDecisionCard(props: ProposalDecisionCardProps) {
  const { proposal, flow, zone, words } = props;
  const [rejecting, setRejecting] = useState(false);
  const { decision } = words;
  const pending = proposal.status === "pending";
  const waitingElsewhere = pending && !proposal.allowed_actions.length;
  const forYou = pending && !waitingElsewhere;
  return (
    <aside aria-label={decision.title} className="min-w-0">
      <Card
        padding="screen"
        tone={forYou ? "accent" : "default"}
        className="flex flex-col gap-3 max-tablet:panel-backdrop-none"
      >
        <CardHead
          title={waitingElsewhere ? decision.waitingTitle : decision.title}
          className="flex-wrap"
        >
          <ProposalStatusPill proposal={proposal} words={words} />
        </CardHead>
        <ProposalDecisionLines {...{ proposal, zone, words }} />
        <ProposalOutcomeBanner {...{ proposal, zone, words }} />
        <Banner tone="info" icon={infoGlyph}>
          <strong>{decision.nothingLead}</strong> {decision.nothing}
        </Banner>
        <ProposalDecisionActions
          {...{ proposal, words }}
          busy={flow.busy}
          onApprove={() => void flow.approve()}
          onReject={() => setRejecting(true)}
        />
      </Card>
      <ProposalReject
        open={rejecting}
        proposal={proposal}
        flow={flow}
        words={words}
        reject={props.reject}
        onClose={() => setRejecting(false)}
      />
    </aside>
  );
}
// D14's decision card (D14 §4): the title and pill, the lines or outcome, that nothing changes on the network, and the buttons.
