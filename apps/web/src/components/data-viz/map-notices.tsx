import { Button } from "@/components/ui/button";

import type { MapAttribution, MapFailure, MapLabels } from "./map-types";

type MapNoticesProps = {
  labels: MapLabels;
  failure: MapFailure | "chunk" | null;
  attribution?: MapAttribution;
  onRetry: () => void;
};

export function MapNotices({
  labels,
  failure,
  attribution,
  onRetry,
}: MapNoticesProps) {
  return (
    <>
      {failure === "webgl" ? (
        <p
          role="status"
          className="absolute inset-0 z-(--z-sticky) grid place-items-center bg-surface-2 p-6 text-center text-body text-text-muted"
        >
          {labels.noWebgl}
        </p>
      ) : null}
      {failure === "chunk" ? (
        <div className="absolute inset-0 z-(--z-sticky) flex flex-col items-center justify-center gap-3 bg-surface-2 p-6 text-center text-body text-text-muted">
          <p role="status">{labels.unavailable}</p>
          <Button kind="secondary" size="sm" onClick={onRetry}>
            {labels.retry}
          </Button>
        </div>
      ) : null}
      <div className="absolute inset-x-3 bottom-3 z-(--z-sticky) flex flex-wrap items-end justify-between gap-2 text-secondary text-text-muted">
        {failure === "tiles" ? (
          <p
            role="status"
            className="flex items-center gap-2 rounded-md bg-surface-1 px-2 py-1"
          >
            {labels.tilesFailed}
            <Button kind="tertiary" size="sm" onClick={onRetry}>
              {labels.retry}
            </Button>
          </p>
        ) : (
          <span />
        )}
        {attribution ? (
          <a
            className="rounded-sm bg-surface-1 px-2 py-1 underline focus-visible:focus-ring"
            href={attribution.href}
            target="_blank"
            rel="noreferrer"
          >
            {attribution.text}
          </a>
        ) : null}
      </div>
    </>
  );
}
// The map's notices: no WebGL, the map's code failing to load, tiles failing over the local style, and the attribution line.
