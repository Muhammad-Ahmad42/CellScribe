"use client";

import { useQueryState } from "nuqs";
import { useCallback } from "react";

export function useFigureParam() {
  const [, setFigure] = useQueryState("figure", { history: "push" });
  return useCallback((factId: string) => void setFigure(factId), [setFigure]);
}
// Opens a figure's source rows (F5 §7, §9): sets ?figure=<factId>, which O5 reads; one history entry per figure opened.
