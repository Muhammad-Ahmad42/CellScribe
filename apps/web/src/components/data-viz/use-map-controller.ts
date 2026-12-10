"use client";

import { tokens } from "@cellscribe/tokens";
import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef } from "react";

import { MAP_GEOMETRY, sceneBounds } from "./map-geometry";
import type { MapController, MapDirection, MapScene } from "./map-types";

const STEPS: Record<MapDirection, [number, number]> = {
  north: [0, -1],
  south: [0, 1],
  west: [-1, 0],
  east: [1, 0],
};

export function fitScene(map: MapLibreMap, scene: MapScene, animate: boolean) {
  const bounds = sceneBounds(scene);
  if (!bounds) return;
  map.fitBounds(bounds, {
    padding: MAP_GEOMETRY.fitPadding,
    maxZoom: MAP_GEOMETRY.fitMaxZoom,
    duration: animate ? tokens.motion.duration.panel : 0,
  });
}

export function useMapController(
  map: MapLibreMap | null,
  scene: MapScene,
  animate: boolean,
  retry: () => void,
  onReady: (controller: MapController | null) => void,
) {
  const latest = useRef({ scene, animate });
  useEffect(() => {
    latest.current = { scene, animate };
  }, [scene, animate]);
  useEffect(() => {
    if (!map) return undefined;
    const still = { duration: 0 };
    onReady({
      zoom: (step) => (step > 0 ? map.zoomIn(still) : map.zoomOut(still)),
      pan: (direction) => {
        const [x, y] = STEPS[direction];
        const canvas = map.getCanvas();
        const dx = x * canvas.clientWidth * MAP_GEOMETRY.panFraction;
        const dy = y * canvas.clientHeight * MAP_GEOMETRY.panFraction;
        map.panBy([dx, dy], still);
      },
      fit: () => fitScene(map, latest.current.scene, latest.current.animate),
      retry,
    });
    return () => onReady(null);
  }, [map, retry, onReady]);
}
// The commands the map's buttons and keys give: zoom and pan without easing, fit with it, and a retry that builds the map again.
