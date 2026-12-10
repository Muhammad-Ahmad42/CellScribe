import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import type { FigureView } from "../lib/run-list-view";

type RunFigureProps = { figure: FigureView; dash: string };

export function RunFigure({ figure, dash }: RunFigureProps) {
  if (figure.text !== null) return <span>{figure.text}</span>;
  return (
    <DeferredTooltip content={figure.reason} side="bottom">
      <span
        tabIndex={0}
        role="img"
        aria-label={figure.name ?? undefined}
        className="rounded-sm focus-visible:focus-ring"
      >
        {dash}
      </span>
    </DeferredTooltip>
  );
}
// A figure of a run, or its dash with the reason in a tooltip and in its accessible name (E1 §8): a missing figure is never 0.
