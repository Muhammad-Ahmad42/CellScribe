"use client";

import { m } from "motion/react";

import { useMotionPreset } from "@/lib/motion/use-motion-preset";

export function MotionPill({ layoutId }: { layoutId: string }) {
  const transition = useMotionPreset("railPill");
  return (
    <m.span
      aria-hidden="true"
      layoutId={layoutId}
      transition={transition}
      className="absolute inset-0 -z-1 rounded-control-lg bg-nav-active shadow-(--shadow-nav-active)"
    />
  );
}
// The sliding current pill (C1 AC17): one shared layout element per rail, jumping under reduced motion.
