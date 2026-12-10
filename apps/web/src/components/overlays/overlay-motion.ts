"use client";

import {
  MotionGlobalConfig,
  type TargetAndTransition,
  useReducedMotion,
} from "motion/react";
import { Direction } from "radix-ui";
import { useEffect } from "react";

import { wakeMotion } from "@/lib/motion/motion-gate";

import { motionPresets, reducedMotionPresets } from "@/styles/motion";

export type OverlayPreset = {
  initial: TargetAndTransition;
  animate: TargetAndTransition;
  exit: TargetAndTransition;
};

export type OverlayEdge = "start" | "end" | "bottom";

const enter = motionPresets.dialog.animate.transition;
const leave = motionPresets.dialog.exit?.transition;

export const fadePreset: OverlayPreset = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: enter },
  exit: { opacity: 0, transition: leave },
};

const reducedFade: OverlayPreset = {
  initial: { opacity: 0 },
  animate: {
    opacity: 1,
    transition: reducedMotionPresets.dialog.animate.transition,
  },
  exit: {
    opacity: 0,
    transition: reducedMotionPresets.dialog.exit?.transition,
  },
};

function away(edge: OverlayEdge, rtl: boolean) {
  if (edge === "bottom") return { y: "100%" };
  const towardEnd = edge === "end" ? !rtl : rtl;
  return { x: towardEnd ? "100%" : "-100%" };
}

export function useSlidePreset(
  edge: OverlayEdge,
  fades = false,
): OverlayPreset {
  const reduced = useReducedMotion();
  const rtl = Direction.useDirection() === "rtl";
  useEffect(wakeMotion, []);
  const hidden = fades ? { ...away(edge, rtl), opacity: 0 } : away(edge, rtl);
  const preset: OverlayPreset = reduced
    ? reducedFade
    : {
        initial: hidden,
        animate: { x: 0, y: 0, opacity: 1, transition: enter },
        exit: { ...hidden, transition: leave },
      };
  if (!MotionGlobalConfig.skipAnimations) return preset;
  return { ...preset, initial: preset.animate };
}
// The scrim's fade and the slide of drawers, sheets and toasts (05 §8); a fade under reduced motion, at rest when animations are skipped.
