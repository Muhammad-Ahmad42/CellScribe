"use client";

import { tokens } from "@cellscribe/tokens";
import { type RefObject, useLayoutEffect, useState } from "react";

const TABLET = `(min-width: ${tokens.breakpoint.tablet}px)`;
const WIDE = `(min-width: ${tokens.breakpoint.wide}px)`;

export type DrawnWidth = { width: number | null; narrow: boolean };

const SCALED: DrawnWidth = { width: null, narrow: false };

export function useDrawnWidth(frame: RefObject<Element | null>) {
  const [drawn, setDrawn] = useState(SCALED);
  useLayoutEffect(() => {
    const element = frame.current;
    if (!element || !("ResizeObserver" in window)) return undefined;
    if (typeof window.matchMedia !== "function") return undefined;
    const queries = [TABLET, WIDE].map((query) => window.matchMedia(query));
    const measure = () => {
      const [tablet, wide] = queries.map(({ matches }) => matches);
      const width = Math.round(element.getBoundingClientRect().width);
      const roomy = width >= tokens.trend.scaleFrom;
      const scaled = width === 0 || (tablet && !wide && roomy);
      const next = scaled ? SCALED : { width, narrow: !tablet };
      setDrawn((was) =>
        was.width === next.width && was.narrow === next.narrow ? was : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const query of queries) query.addEventListener("change", measure);
    return () => {
      observer.disconnect();
      for (const query of queries) query.removeEventListener("change", measure);
    };
  }, [frame]);
  return drawn;
}
// A chart frame's own width when narrow or past the wide breakpoint (D4 §4.3, §10), so its labels keep their size.
