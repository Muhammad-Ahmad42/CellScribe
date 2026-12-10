import { type Map as MapLibreMap, Marker } from "maplibre-gl";

import type { MapScene } from "./map-types";

const POINT_CLASSES =
  "grid size-control-sm place-items-center rounded-full border-0 bg-primary text-control font-semibold text-on-primary tabular-nums focus-visible:focus-ring cursor-pointer";
const POINT_SELECTED = "outline-2 outline-offset-2 outline-primary";
const END_CLASSES =
  "rounded-full bg-surface-1 px-2 text-control font-semibold text-text shadow-pill-outline";

function pointElement(
  label: string,
  number: number,
  selected: boolean,
  select: () => void,
) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `${POINT_CLASSES} ${selected ? POINT_SELECTED : ""}`;
  button.textContent = String(number);
  button.setAttribute("aria-label", label);
  button.setAttribute("aria-pressed", String(selected));
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    select();
  });
  return button;
}

function endElement(text: string) {
  const tag = document.createElement("span");
  tag.className = END_CLASSES;
  tag.textContent = text;
  return tag;
}

export function drawMarkers(
  map: MapLibreMap,
  scene: MapScene,
  selectedId: string | null,
  words: { start: string; end: string },
  onSelect: (id: string) => void,
): () => void {
  const markers = scene.points.map((point) =>
    new Marker({
      element: pointElement(
        point.label,
        point.number,
        point.id === selectedId,
        () => onSelect(point.id),
      ),
    })
      .setLngLat([point.lon, point.lat])
      .addTo(map),
  );
  const line = scene.track?.coordinates ?? [];
  const first = line[0];
  const last = line[line.length - 1];
  if (first && last && line.length > 1) {
    markers.push(
      new Marker({ element: endElement(words.start) })
        .setLngLat([...first])
        .addTo(map),
      new Marker({ element: endElement(words.end) })
        .setLngLat([...last])
        .addTo(map),
    );
  }
  return () => markers.forEach((marker) => marker.remove());
}
// The map's HTML markers: numbered point buttons, and the Start and End tags of a track.
