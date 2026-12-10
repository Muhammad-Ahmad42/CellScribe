import type {
  GeoJSONSource,
  LayerSpecification,
  Map as MapLibreMap,
} from "maplibre-gl";

import { sectorFeatures, trackFeature } from "./map-geometry";
import { type MapPalette, stateMatch } from "./map-palette";
import type { MapScene } from "./map-types";

export const SECTOR_LAYER = "cs-sector-fill";
const SECTORS = "cs-sectors";
const TRACK = "cs-track";
const EMPTY = { type: "FeatureCollection" as const, features: [] };
const LAYERS: LayerSpecification[] = [
  { id: SECTOR_LAYER, type: "fill", source: SECTORS },
  { id: "cs-sector-line", type: "line", source: SECTORS },
  { id: "cs-selected", type: "line", source: SECTORS },
  {
    id: "cs-track-line",
    type: "line",
    source: TRACK,
    layout: { "line-join": "round", "line-cap": "round" },
  },
];

function setSource(map: MapLibreMap, id: string, data: object) {
  const source = map.getSource<GeoJSONSource>(id);
  if (source) source.setData(data as Parameters<GeoJSONSource["setData"]>[0]);
  else map.addSource(id, { type: "geojson", data: data as never });
}

function paint(
  map: MapLibreMap,
  palette: MapPalette,
  selectedId: string | null,
) {
  const ink = palette.primary || palette.ground;
  const fill = stateMatch(palette.fill, ink) as never;
  const stroke = stateMatch(palette.stroke, ink) as never;
  map.setPaintProperty(SECTOR_LAYER, "fill-color", fill);
  map.setPaintProperty("cs-sector-line", "line-color", stroke);
  map.setPaintProperty("cs-sector-line", "line-width", 1.5);
  map.setPaintProperty("cs-selected", "line-color", ink);
  map.setPaintProperty("cs-selected", "line-width", 4);
  map.setFilter("cs-selected", ["==", ["get", "id"], selectedId ?? ""]);
  map.setPaintProperty("cs-track-line", "line-color", ink);
  map.setPaintProperty("cs-track-line", "line-width", 4);
}

export function drawScene(
  map: MapLibreMap,
  scene: MapScene,
  palette: MapPalette,
  selectedId: string | null,
) {
  const track = scene.track;
  setSource(map, SECTORS, sectorFeatures(scene.sectors));
  setSource(
    map,
    TRACK,
    track && track.coordinates.length > 1
      ? trackFeature(track.coordinates)
      : EMPTY,
  );
  LAYERS.filter((layer) => !map.getLayer(layer.id)).forEach((layer) =>
    map.addLayer(layer),
  );
  paint(map, palette, selectedId);
}
// Draws a scene on the map as layers: sector wedges by state, the ringed selection and the track line.
