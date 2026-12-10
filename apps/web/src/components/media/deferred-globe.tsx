"use client";

import { type ComponentType, useEffect, useState } from "react";

import { useIdleReady } from "./use-idle-ready";

export function DeferredGlobe() {
  const idle = useIdleReady();
  const [Globe, setGlobe] = useState<ComponentType | null>(null);
  useEffect(() => {
    if (!idle) return;
    import("./network-globe").then(
      (module) => setGlobe(() => module.NetworkGlobe),
      () => undefined,
    );
  }, [idle]);
  return Globe ? <Globe /> : null;
}
// The globe's code, fetched when the page has settled; the plain ground shows until it draws, and stays if the decoration fails to load.
