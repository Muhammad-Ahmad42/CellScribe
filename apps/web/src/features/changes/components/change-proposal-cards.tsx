import { displayName } from "@/lib/format";

import { windowText } from "../lib/change-proposal-text";
import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";
import { ParameterChangeTable } from "./parameter-change-table";
import { ProposalCard } from "./proposal-card";
import { ProposalCells } from "./proposal-cells";
import { ProposalGuardrails } from "./proposal-guardrails";

type ChangeProposalCardsProps = {
  workspaceId: string;
  proposal: ChangeProposal;
  zone: string;
  words: ProposalWords;
};

export function ChangeProposalCards(props: ChangeProposalCardsProps) {
  const { workspaceId, proposal, zone, words } = props;
  const { change, rollback } = words;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <ProposalCard title={change.title}>
        <div className="flex flex-col gap-2 px-card-inline pb-3 text-body">
          <p>{displayName(proposal.summary)}</p>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2">
            <dt className="text-text-muted">{change.cells}</dt>
            <dd>
              <ProposalCells
                workspaceId={workspaceId}
                cells={proposal.cells}
                words={words}
              />
            </dd>
            <dt className="text-text-muted">{change.window}</dt>
            <dd className="tabular-nums">
              {windowText(proposal.window, zone, words)}
            </dd>
          </dl>
        </div>
        <ParameterChangeTable
          caption={change.caption}
          parameterHead={change.parameter}
          columns={[
            { key: "current", head: change.now },
            { key: "proposed", head: change.proposed },
          ]}
          rows={proposal.parameters}
        />
      </ProposalCard>
      <ProposalCard title={rollback.title}>
        <ParameterChangeTable
          caption={rollback.caption}
          parameterHead={rollback.parameter}
          columns={[{ key: "rollback_value", head: rollback.backTo }]}
          rows={proposal.parameters}
        />
        <p className="px-card-inline pt-2 pb-2 text-meta text-text-muted">
          {rollback.when}
        </p>
      </ProposalCard>
      <ProposalGuardrails proposal={proposal} words={words} />
    </div>
  );
}
// D14's main column (D14 §4): the change, the rollback with when to use it, and the KPIs that must hold.
