"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { mergeClasses } from "@/lib/styling/variants";

import { MapControls } from "./map-controls";
import { handleMapKey } from "./map-keys";
import { MapNotices } from "./map-notices";
import type { MapAttribution, MapLabels, MapScene } from "./map-types";
import { useMapPanel } from "./use-map-panel";

export type {
  MapAttribution,
  MapLabels,
  MapPoint,
  MapScene,
  MapSector,
  MapState,
  MapTrack,
} from "./map-types";

export type MapPanelProps = {
  form: "network" | "session";
  scene: MapScene;
  selectedId: string | null;
  onSelect: (id: string) => void;
  labels: MapLabels;
  attribution?: MapAttribution;
  style?: string;
  onFailure?: (kind: "tiles" | "webgl" | "chunk") => void;
  className?: string;
};

export function MapPanel(props: MapPanelProps) {
  const { form, scene, selectedId, labels, attribution, className } = props;
  const { frame, panel } = useMapPanel(
    form,
    scene,
    labels,
    props.onFailure,
  );
  const { view: Canvas, error, controller, failure } = panel;
  const chosen = [...scene.sectors, ...scene.points].find(
    (place) => place.id === selectedId,
  );
  return (
    <div
      ref={frame}
      data-form={form}
      aria-busy={!Canvas && !error}
      className={mergeClasses(
        "relative aspect-4/3 overflow-hidden bg-surface-2",
        className,
      )}
    >
      <div
        role="group"
        tabIndex={0}
        aria-label={labels.map}
        onKeyDown={(event) => handleMapKey(event, controller)}
        className="absolute inset-0 focus-visible:focus-ring focus-visible:-outline-offset-(--focus-ring-width)"
      >
        {Canvas ? (
          <Canvas
            scene={panel.drawn}
            selectedId={selectedId}
            style={props.style}
            labels={panel.words}
            animate={panel.animate}
            visible={panel.visible}
            onSelect={props.onSelect}
            onReady={panel.setController}
            onFailure={panel.setFailure}
          />
        ) : (
          <Skeleton className="absolute inset-0 rounded-none" />
        )}
      </div>
      {failure !== "webgl" && !error ? (
        <MapControls labels={labels} controller={controller} />
      ) : null}
      <p role="status" aria-live="polite" className="sr-only">
        {chosen?.label}
      </p>
      <MapNotices
        labels={labels}
        failure={error ? "chunk" : failure}
        attribution={attribution}
        onRetry={error ? panel.retry : () => controller?.retry()}
      />
    </div>
  );
}
// The kit's map panel for D6 and K14: sectors, numbered points and a track on a base map, with buttons, keys and a live region.
