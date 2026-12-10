import {
  checkGlyph,
  circleXGlyph,
  clockGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill, type PillLook } from "@/components/ui/pill";

import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";

type PillWord = keyof ProposalWords["pills"];

const LOOKS: Record<PillWord, PillLook> = {
  forYou: { tone: "primary", icon: clockGlyph },
  waiting: { tone: "neutral", icon: clockGlyph },
  approved: { tone: "success", icon: checkGlyph },
  rejected: { tone: "neutral", icon: circleXGlyph },
  expired: { tone: "warning", icon: triangleAlertGlyph },
};

function pillOf(proposal: ChangeProposal): PillWord {
  if (proposal.status !== "pending") return proposal.status;
  return proposal.allowed_actions.length ? "forYou" : "waiting";
}

type ProposalStatusPillProps = {
  proposal: ChangeProposal;
  words: ProposalWords;
  ground?: boolean;
};

export function ProposalStatusPill(props: ProposalStatusPillProps) {
  const word = pillOf(props.proposal);
  return (
    <Pill {...LOOKS[word]} ground={props.ground}>
      {props.words.pills[word]}
    </Pill>
  );
}
// D14's status pill (D14 §8): waiting for you or for approval, approved, rejected or expired, each an icon and a word.
