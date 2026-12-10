import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import type { RowView } from "../lib/report-list-view";

export function ReportScopeCell({ scope }: { scope: RowView["scope"] }) {
  if (!scope.tip) return <span>{scope.text}</span>;
  return (
    <DeferredTooltip content={scope.tip} side="bottom">
      <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
        {scope.text}
      </span>
    </DeferredTooltip>
  );
}
// A report's groups or cells (G1 §4): the text, with the groups beyond the first in a tooltip when "and 2 more" is shown.
