"use client";

import { ActionButton } from "@/components/ui/action-button";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { infoGlyph } from "@/components/ui/icons";
import { useFlag } from "@/lib/session";

import type { EnergySend } from "../hooks/use-energy-send";
import type { EnergyWords } from "../lib/energy-words";
import type { EnergyCandidate } from "../schemas/energy-schema";
import { EnergyOpenProposal } from "./energy-open-proposal";

type EnergySendActionProps = {
  candidate: EnergyCandidate;
  send: EnergySend;
  words: EnergyWords;
};

export function EnergySendAction(props: EnergySendActionProps) {
  const { candidate, send, words } = props;
  const flagged = useFlag("change_proposals");
  const held =
    send.exists?.candidateId === candidate.id ? send.exists.proposalId : null;
  if (held) {
    return (
      <Banner tone="warning" icon={infoGlyph} role="status">
        {words.exists.line}{" "}
        <Button kind="tertiary" size="sm" onClick={() => send.open(held)}>
          {words.exists.open}
        </Button>
      </Banner>
    );
  }
  const proposal = candidate.proposal_id;
  if (proposal) {
    return (
      <EnergyOpenProposal
        block
        words={words}
        onOpen={() => send.open(proposal)}
      />
    );
  }
  const allowed = candidate.allowed_actions.includes("send_for_approval");
  const withheld = candidate.withheld_actions.find(
    (each) => each.action === "send_for_approval",
  );
  if (!flagged || (!allowed && !withheld)) return null;
  return (
    <ActionButton
      kind="primary"
      className="max-tablet:w-full"
      allowed={allowed}
      reason={withheld?.reason}
      loading={send.busy}
      onClick={() => void send.send(candidate)}
    >
      {words.review.send}
    </ActionButton>
  );
}
// The review card's action (D13 §7): send for approval, disabled with its reason; "Open proposal" when one waits; the 409 banner.
