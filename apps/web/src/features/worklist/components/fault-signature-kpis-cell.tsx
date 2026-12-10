import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { TableCell } from "@/components/ui/table-cell";

import { kpiNames } from "../lib/fault-signature-text";
import type { SignatureRule } from "../lib/fault-signature-types";

export function FaultSignatureKpisCell({ rule }: { rule: SignatureRule }) {
  const names = kpiNames(rule);
  return (
    <TableCell className="max-w-approval-text min-w-kpi-grid whitespace-normal max-laptop:hidden">
      <DeferredTooltip content={names}>
        <span className="line-clamp-2 text-text-muted">{names}</span>
      </DeferredTooltip>
    </TableCell>
  );
}
// The KPIs it reads (D7 §6): the names joined by commas, two lines at most with a tooltip, hidden on a tablet where the panel shows them.
