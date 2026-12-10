import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { Icon } from "@/components/ui/icon";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { RowView } from "../lib/run-list-view";

export function FilesFigure({ files }: { files: RowView["files"] }) {
  if (!files.partial) return <span>{files.text}</span>;
  return (
    <DeferredTooltip content={files.tip} side="bottom">
      <span
        tabIndex={0}
        className="inline-flex items-center gap-chip rounded-sm focus-visible:focus-ring"
      >
        <Icon glyph={triangleAlertGlyph} size="sm" className="text-warning" />
        {files.text}
      </span>
    </DeferredTooltip>
  );
}
// The files cell of a run's row (E1 §8): "4 files", or the warning icon and "3 of 4 files" with what is missing in a tooltip.
