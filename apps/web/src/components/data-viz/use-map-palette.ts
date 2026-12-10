"use client";

import { useEffect, useState } from "react";

import { type MapPalette, readPalette } from "./map-palette";

export function useMapPalette(): MapPalette {
  const [palette, setPalette] = useState(readPalette);
  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => setPalette(readPalette()));
    observer.observe(root, { attributes: true });
    return () => observer.disconnect();
  }, []);
  return palette;
}
// The map's palette, read again whenever the theme attributes on the page root change.
