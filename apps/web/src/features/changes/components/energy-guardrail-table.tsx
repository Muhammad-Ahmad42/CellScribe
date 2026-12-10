import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import { nowText } from "../lib/energy-text";
import type { EnergyWords } from "../lib/energy-words";
import type { Guardrail } from "../schemas/energy-schema";
import { EnergyGuardrailPill } from "./energy-guardrail-pill";

type EnergyGuardrailTableProps = {
  guardrails: readonly Guardrail[];
  words: EnergyWords;
};

const NOTES = { at_risk: "atRiskLine", unknown: "unknownLine" } as const;

export function EnergyGuardrailTable({
  guardrails,
  words,
}: EnergyGuardrailTableProps) {
  const head = (
    <>
      <TableHeadCell className="ps-0">{words.review.kpi}</TableHeadCell>
      <TableHeadCell>{words.review.limit}</TableHeadCell>
      <TableHeadCell numeric className="pe-0">
        {words.review.now}
      </TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      density="compact"
      aria-label={words.review.kpi}
      head={head}
    >
      {guardrails.map((each) => (
        <TableRow key={each.kpi_name}>
          <TableCell header className="py-2 ps-0 whitespace-normal">
            <span className="flex flex-col items-start gap-1">
              {each.kpi_name}
              <EnergyGuardrailPill state={each.state} words={words} />
              {each.state === "holds" ? null : (
                <span className="text-meta text-text-muted">
                  {words.states[NOTES[each.state]]}
                </span>
              )}
            </span>
          </TableCell>
          <TableCell className="whitespace-normal">{each.limit}</TableCell>
          <TableCell numeric className="pe-0">
            {nowText(each, words)}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// D4's compact conditions table for a candidate (D13 §4, §8): the KPI with its state, its limit, and the value now or a dash.
