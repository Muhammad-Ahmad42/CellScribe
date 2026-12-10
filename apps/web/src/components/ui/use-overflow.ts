"use client";

import { type RefObject, useEffect, useState } from "react";

export function useOverflow(scroller: RefObject<HTMLElement | null>): boolean {
  const [overflows, setOverflows] = useState(true);
  useEffect(() => {
    const element = scroller.current;
    if (!element || typeof ResizeObserver === "undefined") return undefined;
    const measure = () => {
      if (element.clientWidth === 0) return;
      const wider = element.scrollWidth > element.clientWidth;
      setOverflows(wider || element.scrollHeight > element.clientHeight);
    };
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    if (element.firstElementChild) observer.observe(element.firstElementChild);
    return () => observer.disconnect();
  }, [scroller]);
  return overflows;
}
// Whether a scroller's content is wider or taller than it, measured when either changes size; true until measured, so it starts focusable.
