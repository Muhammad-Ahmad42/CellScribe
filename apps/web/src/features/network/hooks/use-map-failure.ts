"use client";

import { useCallback } from "react";

import type { NetworkHealthWords } from "../lib/network-health-words";
import { viewSaid } from "./use-site-selection";

export function useMapFailure(
  chooseView: (view: string) => void,
  say: (message: string) => void,
  words: NetworkHealthWords,
) {
  return useCallback(
    (kind: "tiles" | "webgl" | "chunk") => {
      if (kind === "tiles") return;
      chooseView("table");
      say(viewSaid(words, "table"));
    },
    [chooseView, say, words],
  );
}
// D6's map failing (D6 §8): no WebGL or its code failing switches to the table with the polite line; failing tiles keep the map.
