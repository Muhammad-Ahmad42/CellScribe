import { Table } from "@/components/ui/table";
import { TableCell } from "@/components/ui/table-cell";
import { TableHeadCell } from "@/components/ui/table-head-cell";
import { TableRow } from "@/components/ui/table-row";

import type { SignatureRule } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";

type SignatureRuleConditionsProps = {
  rule: SignatureRule;
  words: FaultSignatureWords;
  caption: string;
};

export function SignatureRuleConditions({
  rule,
  words,
  caption,
}: SignatureRuleConditionsProps) {
  const { own } = words;
  const head = (
    <>
      <TableHeadCell>{own.kpiColumn}</TableHeadCell>
      <TableHeadCell>{own.condition}</TableHeadCell>
    </>
  );
  return (
    <Table
      framed={false}
      density="compact"
      minWidth="signature-table"
      caption={caption}
      head={head}
    >
      {rule.kpis.map((kpi) => (
        <TableRow key={kpi.kpi_name}>
          <TableCell>{kpi.kpi_name}</TableCell>
          <TableCell className="text-text-muted">{kpi.condition}</TableCell>
        </TableRow>
      ))}
    </Table>
  );
}
// A rule's conditions (D7 §4.4): D4's compact table with the KPI and the condition of each slot, and no day columns.
