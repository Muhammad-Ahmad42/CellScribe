import { TableCell } from "@/components/ui/table-cell";
import { pluralTemplate } from "@/lib/format";

import { reasonOf } from "../lib/fault-signature-text";
import type { SignatureRule } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { FaultSignatureCount } from "./fault-signature-count";
import { FaultSignatureLastFired } from "./fault-signature-last-fired";

type FaultSignatureTodayCellProps = {
  rule: SignatureRule;
  words: FaultSignatureWords;
};

export function FaultSignatureTodayCell({
  rule,
  words,
}: FaultSignatureTodayCellProps) {
  const { own, shared } = words;
  const reason = reasonOf(own, rule);
  const ninety = rule.fired_90d;
  return (
    <TableCell numeric className="max-desktop:py-3">
      <FaultSignatureCount
        value={rule.fired_cells_today}
        forms={own.cells}
        dash={shared.dash}
        reason={reason}
      />
      <span className="flex flex-col text-secondary text-text-muted desktop:hidden">
        <span>
          {ninety === null ? shared.dash : pluralTemplate(own.times, ninety)}
        </span>
        <FaultSignatureLastFired rule={rule} words={words} />
      </span>
    </TableCell>
  );
}
// The Fired today cell (D7 §4.3); on a laptop it also holds the 90-day count and the last day, which have no column there (§10).
