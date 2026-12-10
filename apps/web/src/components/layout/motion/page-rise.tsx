"use client";

import { m } from "motion/react";
import type { ReactNode } from "react";

import { useMotionPreset } from "@/lib/motion/use-motion-preset";

export function PageRise({ children }: { children: ReactNode }) {
  const preset = useMotionPreset("page");
  return (
    <m.div
      initial={preset.initial}
      animate={preset.animate}
      className="flex flex-col gap-page-region"
    >
      {children}
    </m.div>
  );
}
// The page change's layer (C1 §11): a fade with the 8 px rise at the panel duration, a fade alone under reduced motion.
