import { displayName, fillTemplate } from "@/lib/format";

import { atValues } from "../lib/change-proposal-text";
import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";
import { ProposalWaitingLines } from "./proposal-waiting-lines";

type ProposalDecisionLinesProps = {
  proposal: ChangeProposal;
  zone: string;
  words: ProposalWords;
};

export function ProposalDecisionLines(props: ProposalDecisionLinesProps) {
  const { proposal, zone, words } = props;
  return (
    <div className="flex flex-col gap-2 text-body">
      <p className="flex flex-wrap justify-between gap-2 text-meta text-text-muted">
        <span className="text-label tracking-label">
          {fillTemplate(words.decision.writtenBy, {
            writer: displayName(proposal.written_by),
          })}
        </span>
        <span className="tabular-nums">
          {fillTemplate(words.decision.at, atValues(proposal.created_at, zone))}
        </span>
      </p>
      {proposal.status === "pending" ? (
        <ProposalWaitingLines {...props} />
      ) : null}
    </div>
  );
}
// D14's decision card text (D14 §4, §8): who wrote it when, then the waiting lines while it waits.
