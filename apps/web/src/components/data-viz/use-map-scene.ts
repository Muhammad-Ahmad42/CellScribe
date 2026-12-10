"use client";

import { tokens } from "@cellscribe/tokens";
import type { Map as MapLibreMap } from "maplibre-gl";
import { useEffect, useRef } from "react";

import { drawScene, SECTOR_LAYER } from "./map-draw";
import { placeCentre, sceneSignature } from "./map-geometry";
import { drawMarkers } from "./map-markers";
import type { MapPalette } from "./map-palette";
import type { MapCanvasProps } from "./map-types";
import { fitScene } from "./use-map-controller";

type SceneOptions = Pick<
  MapCanvasProps,
  "scene" | "selectedId" | "labels" | "animate" | "visible" | "onSelect"
> & { palette: MapPalette };

type Choose = { current: (id: string) => void };

function useLayers(map: MapLibreMap | null, o: SceneOptions, choose: Choose) {
  const { scene, selectedId, labels, palette } = o;
  useEffect(() => {
    map?.resize();
  }, [map]);
  useEffect(() => {
    if (map) drawScene(map, scene, palette, selectedId);
  }, [map, scene, palette, selectedId]);
  useEffect(() => {
    if (!map) return undefined;
    return drawMarkers(map, scene, selectedId, labels, (id) =>
      choose.current(id),
    );
  }, [map, scene, selectedId, labels, choose]);
}

function useMoves(map: MapLibreMap | null, o: SceneOptions, choose: Choose) {
  const { scene, selectedId, animate } = o;
  const current = useRef(scene);
  const eased = useRef<string | null>(selectedId);
  useEffect(() => {
    current.current = scene;
  }, [scene]);
  useEffect(() => {
    if (!map) return undefined;
    const click = (event: {
      features?: { properties?: { id?: string } }[];
    }) => {
      const id = event.features?.[0]?.properties?.id;
      if (id) choose.current(id);
    };
    map.on("click", SECTOR_LAYER, click);
    return () => void map.off("click", SECTOR_LAYER, click);
  }, [map, choose]);
  const signature = sceneSignature(scene);
  useEffect(() => {
    if (map && signature) fitScene(map, current.current, false);
  }, [map, signature]);
  useEffect(() => {
    if (!map || !selectedId || eased.current === selectedId) return;
    eased.current = selectedId;
    const center = placeCentre(current.current, selectedId);
    const duration = animate ? tokens.motion.duration.panel : 0;
    if (center) map.easeTo({ center, duration });
  }, [map, selectedId, animate]);
}

export function useMapScene(map: MapLibreMap | null, options: SceneOptions) {
  const choose = useRef(options.onSelect);
  useEffect(() => {
    choose.current = options.onSelect;
  }, [options.onSelect]);
  const shown = map && options.visible ? map : null;
  useLayers(shown, options, choose);
  useMoves(shown, options, choose);
}
// Keeps the map in step with its scene while on screen: layers, markers, a click that selects, the first fit, the ease to a selection.
