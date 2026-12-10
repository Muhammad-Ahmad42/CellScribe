"use client";

import { type ComponentType, type ReactNode, useEffect, useState } from "react";

import { motionWoken } from "@/lib/motion/motion-gate";

export interface MotionParts {
  PageRise: ComponentType<{ children: ReactNode }>;
  MotionPill: ComponentType<{ layoutId: string }>;
}

let parts: MotionParts | null = null;
let loading: Promise<MotionParts> | null = null;

export function loadMotionParts(): Promise<MotionParts> {
  loading ??= motionWoken()
    .then(() => import("./motion-parts-impl"))
    .then((module) => {
      parts = { PageRise: module.PageRise, MotionPill: module.MotionPill };
      return parts;
    });
  return loading;
}

export const loadedMotionParts = (): MotionParts | null => parts;

export function useMotionParts(): MotionParts | null {
  const [found, setFound] = useState(parts);
  useEffect(() => {
    let live = true;
    void loadMotionParts().then((loaded) => {
      if (live) setFound(loaded);
    });
    return () => {
      live = false;
    };
  }, []);
  return found;
}
// The frame's moving parts on demand (P147): loaded after the first interaction, used once there, plain until then.
