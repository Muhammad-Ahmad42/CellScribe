"use client";

import { useMotionParts } from "../motion/motion-parts";

export function RailPill({ layoutId }: { layoutId: string }) {
  const parts = useMotionParts();
  if (parts) return <parts.MotionPill layoutId={layoutId} />;
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 -z-1 rounded-control-lg bg-nav-active shadow-(--shadow-nav-active)"
    />
  );
}
// The current pill (C1 AC17): still until Motion may run, then the shared layout pill that slides to the new current item.
