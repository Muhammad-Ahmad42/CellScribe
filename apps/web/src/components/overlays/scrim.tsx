"use client";

import { m, type HTMLMotionProps } from "motion/react";

import { mergeClasses } from "@/lib/styling/variants";

import { fadePreset } from "./overlay-motion";

export function Scrim({ className, ...rest }: HTMLMotionProps<"div">) {
  return (
    <m.div
      aria-hidden="true"
      initial={fadePreset.initial}
      animate={fadePreset.animate}
      exit={fadePreset.exit}
      className={mergeClasses("fixed inset-0 bg-scrim", className)}
      {...rest}
    />
  );
}
// The Scrim (cs-scrim): the plain dimming layer under dialogs, drawers and sheets, fading with them.
