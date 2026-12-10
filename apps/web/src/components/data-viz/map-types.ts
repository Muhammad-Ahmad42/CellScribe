export type MapState =
  "critical" | "major" | "minor" | "normal" | "nodata" | "neutral";

export type MapSector = {
  id: string;
  label: string;
  lat: number;
  lon: number;
  azimuth: number | null;
  beamwidth?: number;
  state: MapState;
};

export type MapPoint = {
  id: string;
  label: string;
  lat: number;
  lon: number;
  number: number;
};

export type MapTrack = { coordinates: readonly (readonly [number, number])[] };

export type MapScene = {
  sectors: readonly MapSector[];
  points: readonly MapPoint[];
  track?: MapTrack;
};

export type MapDirection = "north" | "south" | "west" | "east";

export type MapFailure = "tiles" | "webgl";

export type MapController = {
  zoom(step: 1 | -1): void;
  pan(direction: MapDirection): void;
  fit(): void;
  retry(): void;
};

export type MapLabels = {
  map: string;
  zoomIn: string;
  zoomOut: string;
  panNorth: string;
  panSouth: string;
  panWest: string;
  panEast: string;
  fit: string;
  start: string;
  end: string;
  gesture: string;
  tilesFailed: string;
  noWebgl: string;
  unavailable: string;
  retry: string;
};

export type MapAttribution = { text: string; href?: string };

export type MapCanvasProps = {
  scene: MapScene;
  selectedId: string | null;
  style?: string;
  labels: Pick<MapLabels, "map" | "start" | "end" | "gesture">;
  animate: boolean;
  visible: boolean;
  onSelect: (id: string) => void;
  onReady: (controller: MapController | null) => void;
  onFailure: (failure: MapFailure | null) => void;
};
// The shapes MapPanel takes and its map part exchanges: places, a track, labels, and the controller the buttons drive.
