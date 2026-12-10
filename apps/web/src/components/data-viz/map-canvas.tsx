"use client";

import "maplibre-gl/dist/maplibre-gl.css";

import { useRef } from "react";

import type { MapCanvasProps } from "./map-types";
import { useMapController } from "./use-map-controller";
import { useMapInstance } from "./use-map-instance";
import { useMapPalette } from "./use-map-palette";
import { useMapScene } from "./use-map-scene";

export function MapCanvas(props: MapCanvasProps) {
  const { scene, animate, onReady, onFailure, labels, style } = props;
  const container = useRef<HTMLDivElement>(null);
  const palette = useMapPalette();
  const { map, retry } = useMapInstance(container, {
    style,
    labels,
    onFailure,
  });
  useMapScene(map, { ...props, palette });
  useMapController(map, scene, animate, retry, onReady);
  return <div ref={container} className="absolute inset-0" />;
}
// The map itself, the one part that loads MapLibre: it holds the canvas and wires the scene and the controller to it.
