import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Icon } from "@/components/ui/icon";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { RowView } from "../lib/report-list-view";

type ReportHealthCellProps = { row: RowView; dash: string };

export function ReportHealthCell({ row, dash }: ReportHealthCellProps) {
  const { health, partial } = row;
  const figure =
    health.text !== null ? (
      <span>{health.text}</span>
    ) : (
      <DeferredTooltip content={health.reason} side="bottom">
        <span
          tabIndex={0}
          role="img"
          aria-label={health.name}
          className="rounded-sm focus-visible:focus-ring"
        >
          {dash}
        </span>
      </DeferredTooltip>
    );
  return (
    <span className="flex flex-col items-end">
      {figure}
      {partial ? (
        <DeferredTooltip content={partial.tip} side="bottom">
          <span
            tabIndex={0}
            className="inline-flex items-center gap-chip rounded-sm text-meta text-warning focus-visible:focus-ring"
          >
            <Icon glyph={triangleAlertGlyph} size="sm" />
            {partial.text}
          </span>
        </DeferredTooltip>
      ) : null}
    </span>
  );
}
// The data-health cell of a report's row (G1 §4, §8): "92 of 100" or a dash with its reason, and the partial mark under it.
