"use client";

import { type ReactNode, useState } from "react";

import { tv } from "@/lib/styling/variants";

import { loadedMotionParts } from "./motion/motion-parts";

const layer = tv({
  base: "flex flex-col gap-page-region",
  variants: { rise: { true: "page-rise-in" } },
});

type PageLayerProps = { animate: boolean; children: ReactNode };

export function PageLayer({ animate, children }: PageLayerProps) {
  const [parts] = useState(() => (animate ? loadedMotionParts() : null));
  if (parts) return <parts.PageRise>{children}</parts.PageRise>;
  return <div className={layer({ rise: animate })}>{children}</div>;
}
// One page's layer: after a navigation it rises in with Motion, or with the CSS rise until Motion has loaded; its form never changes.
