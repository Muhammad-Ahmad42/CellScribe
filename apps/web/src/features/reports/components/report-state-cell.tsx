import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Icon } from "@/components/ui/icon";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { RowView } from "../lib/report-list-view";

type ReportStateCellProps = { row: RowView; withLine?: boolean };

export function ReportStateCell({
  row,
  withLine = true,
}: ReportStateCellProps) {
  const { state, changed } = row;
  const pill = (
    <Pill
      tone={state.tone}
      icon={state.icon}
      tabIndex={state.tip ? 0 : undefined}
    >
      {state.word}
    </Pill>
  );
  return (
    <span className="flex flex-col items-start gap-1">
      {state.tip ? (
        <DeferredTooltip content={state.tip} side="bottom">
          {pill}
        </DeferredTooltip>
      ) : (
        pill
      )}
      {changed && withLine ? (
        <span className="inline-flex items-center gap-chip text-meta text-warning">
          <Icon glyph={triangleAlertGlyph} size="sm" />
          {changed}
        </span>
      ) : null}
    </span>
  );
}
// A report's state pill and, when its data changed after sending, the warning line under it (G1 §8).
