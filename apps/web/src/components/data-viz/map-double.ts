type Handler = (event?: object) => void;

export type DoubleMap = {
  fire(type: string, event?: object): void;
  calls: Record<string, unknown[][]>;
  layerClick?: Handler;
};

export const doubles = {
  maps: [] as DoubleMap[],
  noWebgl: false,
  reduced: false,
};

class FakeMap {
  handlers: Record<string, Handler[]> = {};
  calls: Record<string, unknown[][]> = {};
  layerClick?: Handler;
  layers = new Set<string>();
  constructor() {
    if (doubles.noWebgl) throw new Error("no webgl");
    doubles.maps.push(this);
  }
  record(name: string, args: unknown[]) {
    (this.calls[name] ??= []).push(args);
  }
  on(type: string, first: unknown, second?: Handler) {
    if (type === "click" && second) this.layerClick = second;
    else (this.handlers[type] ??= []).push(first as Handler);
  }
  off() {}
  fire(type: string, event?: object) {
    this.handlers[type]?.forEach((handler) => handler(event));
  }
  getSource() {
    return undefined;
  }
  addSource() {}
  getLayer(id: string) {
    return this.layers.has(id) ? {} : undefined;
  }
  addLayer(layer: { id: string }) {
    this.layers.add(layer.id);
  }
  setPaintProperty() {}
  setFilter() {}
  getCanvas() {
    return { clientWidth: 400, clientHeight: 200 };
  }
  resize() {}
  remove() {
    this.record("remove", []);
  }
  zoomIn(...a: unknown[]) {
    this.record("zoomIn", a);
  }
  zoomOut(...a: unknown[]) {
    this.record("zoomOut", a);
  }
  panBy(...a: unknown[]) {
    this.record("panBy", a);
  }
  fitBounds(...a: unknown[]) {
    this.record("fitBounds", a);
  }
  easeTo(...a: unknown[]) {
    this.record("easeTo", a);
  }
}
class FakeMarker {
  element: HTMLElement;
  constructor(options: { element: HTMLElement }) {
    this.element = options.element;
  }
  setLngLat() {
    return this;
  }
  addTo() {
    document.body.append(this.element);
    return this;
  }
  remove() {
    this.element.remove();
  }
}

export function maplibreDouble() {
  return { Map: FakeMap, Marker: FakeMarker, setWorkerUrl: () => undefined };
}

export const mapLabels = {
  map: "Map of 2 sites in every group",
  zoomIn: "Zoom in",
  zoomOut: "Zoom out",
  panNorth: "Pan north",
  panSouth: "Pan south",
  panWest: "Pan west",
  panEast: "Pan east",
  fit: "Fit to sites",
  start: "Start",
  end: "End",
  gesture: "Use two fingers to move the map",
  tilesFailed: "Couldn't load the map. The list still shows every site.",
  noWebgl: "This browser can't draw the map. The list still shows every site.",
  unavailable: "Couldn't load the map code.",
  retry: "Retry",
};

export const mapScene = {
  sectors: [
    {
      id: "0412",
      label: "0412: 3 cells, critical",
      lat: 24.7,
      lon: 46.7,
      azimuth: 120,
      state: "critical" as const,
    },
    {
      id: "0174",
      label: "0174: 2 cells, within normal",
      lat: 24.8,
      lon: 46.8,
      azimuth: null,
      state: "normal" as const,
    },
  ],
  points: [{ id: "p1", label: "Point 1", lat: 24.7, lon: 46.7, number: 1 }],
};
// A double of MapLibre and the labels and scene its tests share; the double records calls and lets a test fire the map's events.
