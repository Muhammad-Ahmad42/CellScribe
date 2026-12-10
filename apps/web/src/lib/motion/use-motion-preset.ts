"use client";

import { MotionGlobalConfig, useReducedMotion } from "motion/react";
import { useEffect } from "react";

import { motionPresets, reducedMotionPresets } from "@/styles/motion";

import { wakeMotion } from "./motion-gate";

type PresetName = keyof typeof motionPresets;

function atRest<Value>(preset: Value): Value {
  if (typeof preset !== "object" || preset === null) return preset;
  if (!("initial" in preset) || !("animate" in preset)) return preset;
  return { ...preset, initial: preset.animate };
}

export function useMotionPreset<Name extends PresetName>(
  name: Name,
  moving = true,
) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (moving) wakeMotion();
  }, [moving]);
  const preset = (reduced ? reducedMotionPresets : motionPresets)[name];
  return MotionGlobalConfig.skipAnimations ? atRest(preset) : preset;
}
// Picks a motion preset or its reduced form; a part that moves wakes Motion, and with animations skipped it starts at rest.
