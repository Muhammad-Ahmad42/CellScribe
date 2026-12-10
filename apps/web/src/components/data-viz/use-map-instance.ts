"use client";

import { Map as MapLibreMap, setWorkerUrl } from "maplibre-gl";
import { type RefObject, useCallback, useEffect, useState } from "react";

import { readPalette } from "./map-palette";
import type { MapCanvasProps } from "./map-types";

let workerSet = false;

function pointAtOwnWorker() {
  if (workerSet) return;
  workerSet = true;
  setWorkerUrl(
    new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString(),
  );
}

const COARSE = "(pointer: coarse)";

function localStyle(ground: string) {
  return {
    version: 8 as const,
    sources: {},
    layers: [
      {
        id: "cs-ground",
        type: "background" as const,
        paint: { "background-color": ground || "transparent" },
      },
    ],
  };
}

function createMap(
  element: HTMLElement,
  style: string | undefined,
  gesture: string,
) {
  pointAtOwnWorker();
  return new MapLibreMap({
    container: element,
    style: style ?? localStyle(readPalette().ground),
    center: [0, 0],
    zoom: 1,
    attributionControl: false,
    keyboard: false,
    cooperativeGestures: window.matchMedia?.(COARSE).matches ?? false,
    locale: {
      "CooperativeGesturesHandler.WindowsHelpText": gesture,
      "CooperativeGesturesHandler.MacHelpText": gesture,
      "CooperativeGesturesHandler.MobileHelpText": gesture,
    },
  });
}

function isTileError(event: object) {
  const { sourceId } = event as { sourceId?: unknown };
  return !(typeof sourceId === "string" && sourceId.startsWith("cs-"));
}

type Options = Pick<MapCanvasProps, "style" | "labels" | "onFailure">;

export function useMapInstance(
  container: RefObject<HTMLDivElement | null>,
  { style, labels, onFailure }: Options,
) {
  const [ready, setReady] = useState<MapLibreMap | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { gesture } = labels;
  useEffect(() => {
    const element = container.current;
    if (!element) return undefined;
    let instance: MapLibreMap;
    try {
      instance = createMap(element, style, gesture);
    } catch {
      onFailure("webgl");
      return undefined;
    }
    onFailure(null);
    instance.on("load", () => setReady(instance));
    instance.on("error", (event) => isTileError(event) && onFailure("tiles"));
    return () => {
      setReady(null);
      instance.remove();
    };
  }, [container, style, gesture, onFailure, attempt]);
  const retry = useCallback(() => setAttempt((count) => count + 1), []);
  return { map: ready, retry };
}
// Creates the MapLibre map in its container and removes it on unmount; no WebGL and tile errors go to onFailure.
