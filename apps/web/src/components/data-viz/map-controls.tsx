import { IconButton } from "@/components/ui/icon-button";
import {
  chevronDownGlyph,
  chevronLeftGlyph,
  chevronRightGlyph,
  chevronUpGlyph,
  mapPinGlyph,
  minusGlyph,
  plusGlyph,
} from "@/components/ui/icons";

import type { MapController, MapLabels } from "./map-types";

type MapControlsProps = {
  labels: MapLabels;
  controller: MapController | null;
};

export function MapControls({ labels, controller }: MapControlsProps) {
  const buttons = [
    [plusGlyph, labels.zoomIn, () => controller?.zoom(1)],
    [minusGlyph, labels.zoomOut, () => controller?.zoom(-1)],
    [chevronUpGlyph, labels.panNorth, () => controller?.pan("north")],
    [chevronDownGlyph, labels.panSouth, () => controller?.pan("south")],
    [chevronLeftGlyph, labels.panWest, () => controller?.pan("west")],
    [chevronRightGlyph, labels.panEast, () => controller?.pan("east")],
    [mapPinGlyph, labels.fit, () => controller?.fit()],
  ] as const;
  return (
    <div className="absolute end-3 top-3 z-(--z-sticky) flex flex-col gap-2">
      {buttons.map(([icon, label, act]) => (
        <IconButton
          key={label}
          outline
          icon={icon}
          label={label}
          disabled={!controller}
          onClick={act}
        />
      ))}
    </div>
  );
}
// The map's buttons, stacked at the inline end: zoom in and out, pan four ways, and fit.
