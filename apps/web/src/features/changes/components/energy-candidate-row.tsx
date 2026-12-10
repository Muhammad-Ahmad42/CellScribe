import { Button } from "@/components/ui/button";
import { statusWaitingGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";
import { displayName } from "@/lib/format";

import { windowText } from "../lib/energy-text";
import type { EnergyWords } from "../lib/energy-words";
import type { EnergyCandidate } from "../schemas/energy-schema";
import { EnergyGuardrailList } from "./energy-guardrail-list";
import { EnergyOpenProposal } from "./energy-open-proposal";

type EnergyCandidateRowProps = {
  row: EnergyCandidate;
  selected: boolean;
  zone: string;
  words: EnergyWords;
  onChoose: (id: string) => void;
  onOpen: (proposalId: string) => void;
};

export function EnergyCandidateRow(props: EnergyCandidateRowProps) {
  const { row, selected, zone, words, onChoose, onOpen } = props;
  const proposal = row.proposal_id;
  return (
    <TableRow
      selected={selected}
      className="cursor-pointer"
      onClick={() => onChoose(row.id)}
    >
      <TableCell header className="ps-card-inline">
        <span className="block font-semibold">
          {displayName(row.cell_name)}
        </span>
        <span className="block text-meta text-text-muted">
          {displayName(row.site_name)}
        </span>
      </TableCell>
      <TableCell className="whitespace-normal tabular-nums">
        {windowText(row.window, zone, words)}
      </TableCell>
      <TableCell>
        <span className="flex flex-col items-start gap-1">
          <Pill tone="neutral">{words.kinds[row.kind]}</Pill>
          {proposal ? (
            <Pill tone="outline" icon={statusWaitingGlyph}>
              {words.row.waiting}
            </Pill>
          ) : null}
        </span>
      </TableCell>
      <TableCell>
        <EnergyGuardrailList guardrails={row.guardrails} words={words} />
      </TableCell>
      <TableCell className="pe-card-inline">
        {proposal ? (
          <EnergyOpenProposal words={words} onOpen={() => onOpen(proposal)} />
        ) : (
          <Button kind="tertiary" size="sm">
            {words.row.review}
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
}
// One candidate's row (D13 §4, §7): a press anywhere reviews it; a waiting one shows its pill and "Open proposal".
