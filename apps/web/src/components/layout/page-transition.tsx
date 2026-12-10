"use client";

import { usePathname } from "next/navigation";
import { type ReactNode, useEffect } from "react";

import { usePageNavigated } from "@/lib/frame";

import { loadMotionParts } from "./motion/motion-parts";
import { PageLayer } from "./page-layer";

export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const navigated = usePageNavigated();
  useEffect(() => {
    void loadMotionParts();
  }, []);
  return (
    <PageLayer key={pathname} animate={navigated}>
      {children}
    </PageLayer>
  );
}
// The page change (C1 §11): each new page gets its own layer, which rises in at the panel duration once Motion is loaded.
