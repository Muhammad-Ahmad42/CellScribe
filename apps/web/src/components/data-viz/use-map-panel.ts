"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";

import { createChunk, useChunk } from "@/lib/chunks";

import type {
  MapCanvasProps,
  MapController,
  MapFailure,
  MapLabels,
  MapScene,
} from "./map-types";
import { useOnScreen } from "./use-on-screen";

const canvas = createChunk<MapCanvasProps>(
  async () => (await import("./map-canvas")).MapCanvas,
);

function sceneFor(form: "network" | "session", scene: MapScene): MapScene {
  if (form === "network") return scene;
  const sectors = scene.sectors.map((s) => ({
    ...s,
    state: "neutral" as const,
  }));
  return { ...scene, sectors };
}

export function useMapPanel(
  form: "network" | "session",
  scene: MapScene,
  labels: MapLabels,
  onFailure?: (kind: MapFailure | "chunk") => void,
) {
  const frame = useRef<HTMLDivElement>(null);
  const visible = useOnScreen(frame);
  const animate = !useReducedMotion();
  const [controller, setController] = useState<MapController | null>(null);
  const [failure, setFailure] = useState<MapFailure | null>(null);
  const chunk = useChunk(canvas);
  const report = useRef(onFailure);
  useEffect(() => {
    report.current = onFailure;
  }, [onFailure]);
  const kind = chunk.error ? "chunk" : failure;
  useEffect(() => {
    if (kind) report.current?.(kind);
  }, [kind]);
  const drawn = useMemo(() => sceneFor(form, scene), [form, scene]);
  const { map, start, end, gesture } = labels;
  const words = useMemo(
    () => ({ map, start, end, gesture }),
    [map, start, end, gesture],
  );
  const panel = {
    visible,
    animate,
    controller,
    setController,
    failure,
    setFailure,
    drawn,
    words,
    ...chunk,
  };
  return { frame, panel };
}
// The state behind MapPanel: the map's chunk, what is on screen, the controller its buttons drive, and any failure.
