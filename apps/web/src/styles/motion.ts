import { tokens } from "@cellscribe/tokens";
import type { TargetAndTransition, Transition } from "motion/react";

const { duration, ease, pageRise, dialogEnterScale } = tokens.motion;

const over = (milliseconds: number): Transition => ({
  duration: milliseconds / 1000,
  ease: [...ease.enter],
});

const away = (milliseconds: number): Transition => ({
  duration: milliseconds / 1000,
  ease: [...ease.exit],
});

export const instant: Transition = { duration: 0 };

type Preset = {
  initial: TargetAndTransition;
  animate: TargetAndTransition;
  exit?: TargetAndTransition;
};

export type MotionPresets = {
  page: Preset;
  railPill: Transition;
  dialog: Preset;
  menu: Preset;
  chartReveal: Preset;
};

export const motionPresets: MotionPresets = {
  page: {
    initial: { opacity: 0, y: pageRise },
    animate: { opacity: 1, y: 0, transition: over(duration.panel) },
  },
  railPill: over(duration.panel),
  dialog: {
    initial: { opacity: 0, scale: dialogEnterScale },
    animate: { opacity: 1, scale: 1, transition: over(duration.panel) },
    exit: {
      opacity: 0,
      scale: dialogEnterScale,
      transition: away(duration.panel),
    },
  },
  menu: {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: over(duration.menu) },
    exit: { opacity: 0, transition: away(duration.menu) },
  },
  chartReveal: {
    initial: { pathLength: 0 },
    animate: { pathLength: 1, transition: over(duration.panel) },
  },
};

export const reducedMotionPresets: MotionPresets = {
  page: {
    initial: { opacity: 0, y: 0 },
    animate: { opacity: 1, y: 0, transition: over(duration.fade) },
  },
  railPill: instant,
  dialog: {
    initial: { opacity: 0, scale: 1 },
    animate: { opacity: 1, scale: 1, transition: over(duration.fade) },
    exit: { opacity: 0, scale: 1, transition: away(duration.fade) },
  },
  menu: {
    initial: { opacity: 1 },
    animate: { opacity: 1, transition: instant },
    exit: { opacity: 0, transition: instant },
  },
  chartReveal: {
    initial: { pathLength: 1 },
    animate: { pathLength: 1, transition: instant },
  },
};
// The motion presets of 05 §8 from the token source, and their reduced forms: fades on --dur-fade (P152), menus instant, charts still.
