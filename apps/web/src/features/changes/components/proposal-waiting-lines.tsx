import { fillTemplate, formatInstantDayWithYear } from "@/lib/format";

import { atValues, rolesText } from "../lib/change-proposal-text";
import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";

type ProposalWaitingLinesProps = {
  proposal: ChangeProposal;
  zone: string;
  words: ProposalWords;
};

export function ProposalWaitingLines(props: ProposalWaitingLinesProps) {
  const { proposal, zone, words } = props;
  const { decision } = words;
  const { approval } = proposal;
  const roles = rolesText(approval.required_roles);
  const day = formatInstantDayWithYear(approval.requested_at, zone);
  const forYou = proposal.allowed_actions.length > 0;
  return (
    <>
      <p>
        {forYou
          ? fillTemplate(decision.who, { roles, why: approval.why })
          : fillTemplate(decision.waitingLine, { roles, day })}
      </p>
      <p className="text-meta text-text-muted tabular-nums">
        {fillTemplate(decision.since, atValues(approval.requested_at, zone))}
      </p>
      {approval.expires_at ? (
        <p className="text-meta text-text-muted tabular-nums">
          {fillTemplate(decision.expires, {
            day: formatInstantDayWithYear(approval.expires_at, zone),
          })}
        </p>
      ) : null}
    </>
  );
}
// D14's waiting lines (D14 §8): who must approve and why, since when, and when the approval expires.
