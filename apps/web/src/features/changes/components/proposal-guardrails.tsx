import { NotEnoughData } from "@/components/feedback/not-enough-data";
import {
  circleCheckGlyph,
  statusUnknownGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill, type PillLook } from "@/components/ui/pill";
import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { guardrailFigure } from "../lib/change-proposal-text";
import type { ProposalWords } from "../lib/change-proposal-words";
import type { ChangeProposal } from "../schemas/change-proposal-schema";
import { ProposalCard } from "./proposal-card";

type Guardrail = ChangeProposal["guardrails"][number];

const LOOKS: Record<Guardrail["state"], PillLook> = {
  holds: { tone: "success", icon: circleCheckGlyph },
  at_risk: { tone: "warning", icon: triangleAlertGlyph },
  unknown: { tone: "outline", icon: statusUnknownGlyph },
};

function row(each: Guardrail, words: ProposalWords) {
  const { guardrails } = words;
  return (
    <TableRow key={each.kpi_name}>
      <TableCell className="ps-card-inline whitespace-normal">
        {each.kpi_name}
      </TableCell>
      <TableCell className="whitespace-normal">{each.limit}</TableCell>
      <TableCell>
        <span className="flex flex-wrap items-center gap-2 tabular-nums">
          {each.now === null
            ? guardrails.dash
            : guardrailFigure(each.now, each.unit)}
          <Pill {...LOOKS[each.state]}>{guardrails[each.state]}</Pill>
        </span>
      </TableCell>
    </TableRow>
  );
}

export function ProposalGuardrails(props: {
  proposal: ChangeProposal;
  words: ProposalWords;
}) {
  const { proposal, words } = props;
  const { guardrails } = words;
  if (!proposal.guardrails.length) {
    return (
      <NotEnoughData
        label={guardrails.title}
        title={guardrails.none}
        description={guardrails.noneLine}
      />
    );
  }
  const head = [guardrails.kpi, guardrails.limit, guardrails.now];
  return (
    <ProposalCard title={guardrails.title}>
      <Table
        framed={false}
        density="compact"
        minWidth="card-table"
        caption={guardrails.title}
        head={head.map((name) => (
          <TableHeadCell key={name}>{name}</TableHeadCell>
        ))}
      >
        {proposal.guardrails.map((each) => row(each, words))}
      </Table>
    </ProposalCard>
  );
}
// D14's KPIs that must hold (D14 §8): limit and latest value with its state, a dash when unmeasured, or Not enough data.
