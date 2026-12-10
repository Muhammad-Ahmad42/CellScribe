import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { fillTemplate } from "@/lib/format";

import type { PreviewWords } from "../lib/report-preview-words";

type ReportMissingValueProps = {
  reason: string | null;
  words: PreviewWords["cells"];
};

export function ReportMissingValue({ reason, words }: ReportMissingValueProps) {
  if (!reason) return <span>{words.dash}</span>;
  return (
    <DeferredTooltip content={reason}>
      <span tabIndex={0}>
        <span aria-hidden="true">{words.dash}</span>
        <span className="sr-only">
          {fillTemplate(words.noValue, { reason })}
        </span>
      </span>
    </DeferredTooltip>
  );
}
// A figure nobody has (G2 §6): a dash with its reason in a tooltip and for screen readers, never 0.
