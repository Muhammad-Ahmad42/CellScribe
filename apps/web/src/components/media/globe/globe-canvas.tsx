"use client";

import { useEffect, useRef } from "react";

function canDraw(): boolean {
  return "ResizeObserver" in window && "IntersectionObserver" in window;
}

export function GlobeCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    if (!element || !canDraw()) return;
    let stop: (() => void) | undefined;
    let gone = false;
    void import("./globe-loop").then(({ startGlobe }) => {
      const context = element.getContext("2d");
      if (gone || !context) return;
      stop = startGlobe(element, context);
    });
    return () => {
      gone = true;
      stop?.();
    };
  }, []);
  return (
    <canvas ref={canvas} className="absolute inset-[18.75%] size-[62.5%]" />
  );
}
// The globe's canvas, inside its halo box; the drawing code loads in its own chunk after the page and only where it can run.
