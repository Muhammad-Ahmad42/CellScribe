import { TableCell } from "@/components/ui/table-cell";

import type { SignatureRule } from "../lib/fault-signature-types";
import type { FaultSignatureWords } from "../lib/fault-signature-words";
import { reasonOf } from "../lib/fault-signature-text";
import { FaultSignatureCount } from "./fault-signature-count";
import { FaultSignatureLastFired } from "./fault-signature-last-fired";

type FaultSignatureCountsCellsProps = {
  rule: SignatureRule;
  words: FaultSignatureWords;
};

export function FaultSignatureCountsCells({
  rule,
  words,
}: FaultSignatureCountsCellsProps) {
  const { own, shared } = words;
  return (
    <>
      <TableCell numeric className="max-desktop:hidden">
        <FaultSignatureCount
          value={rule.fired_90d}
          forms={own.times}
          dash={shared.dash}
          reason={reasonOf(own, rule)}
        />
      </TableCell>
      <TableCell className="max-desktop:hidden">
        <FaultSignatureLastFired rule={rule} words={words} />
      </TableCell>
    </>
  );
}
// The row's Last 90 days and Last fired cells (D7 §4.3), which fold under Fired today on a laptop (§10).
