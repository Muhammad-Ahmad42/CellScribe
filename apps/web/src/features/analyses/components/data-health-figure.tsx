import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { FigureView } from "../lib/load-health-view";

type DataHealthFigureProps = {
  figure: FigureView;
  reason: string;
  dash: string;
};

export function DataHealthFigure({
  figure,
  reason,
  dash,
}: DataHealthFigureProps) {
  const { label, value } = figure;
  return (
    <div className="flex min-w-0 flex-col">
      <dt className="text-meta text-text-muted">{label}</dt>
      <dd className="font-medium tabular-nums">
        {value ?? (
          <DeferredTooltip content={reason} side="bottom">
            <span tabIndex={0} className="rounded-sm focus-visible:focus-ring">
              <span aria-hidden="true">{dash}</span>
              <VisuallyHidden>{reason}</VisuallyHidden>
            </span>
          </DeferredTooltip>
        )}
      </dd>
    </div>
  );
}
// One of E4's six figures (E4 §2, §8): its label over its value, or a dash whose reason is its tooltip and its accessible name.
