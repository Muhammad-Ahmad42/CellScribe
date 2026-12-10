import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import { siteLine } from "../lib/visits-view";
import type { VisitsWords } from "../lib/visits-words";
import type { Visit } from "../schemas/visits-schema";

type VisitSiteCellProps = { visit: Visit; words: VisitsWords };

export function VisitSiteCell({ visit, words }: VisitSiteCellProps) {
  const line = siteLine(visit, words);
  return (
    <div className="flex flex-col">
      <span>{line.site}</span>
      <DeferredTooltip content={line.names}>
        <span
          tabIndex={0}
          className="w-fit text-meta text-text-muted focus-visible:focus-ring"
        >
          {line.cells}
        </span>
      </DeferredTooltip>
    </div>
  );
}
// A visit's site (K13 §6): "Site 0412" over its cell count in Mist, the cell names in a tooltip.
