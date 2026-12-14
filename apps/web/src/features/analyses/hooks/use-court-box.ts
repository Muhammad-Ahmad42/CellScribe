"use client";

import { useEffect, useRef, useState } from "react";

import type { Box, Point } from "../lib/shot-path";

export function useCourtBox() {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const read = () => {
      const { width, height } = element.getBoundingClientRect();
      const rtl = getComputedStyle(element).direction === "rtl";
      setBox({ width, height, rtl });
    };
    read();
    if (typeof ResizeObserver === "undefined") return;
    const watcher = new ResizeObserver(read);
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);
  return { ref, box };
}

export function buttonCentre(dropId: string): Point | null {
  const zone = document.getElementById(dropId);
  const button = zone?.querySelector("button")?.getBoundingClientRect();
  const frame = zone?.getBoundingClientRect();
  if (!button || !frame) return null;
  return {
    x: button.left - frame.left + button.width / 2,
    y: button.top - frame.top + button.height / 2,
  };
}
// Measures the court (size and direction) and finds the centre of "Choose files" relative to the box.
