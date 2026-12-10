"use client";

import { parseAsString, useQueryState } from "nuqs";

export function useFigureParam(): (factId: string) => void {
  const [, setFigure] = useQueryState("figure", parseAsString);
  return (factId) => void setFigure(factId, { history: "push" });
}
// G2's ?figure= (G2 §7): a note's figure sets it, and O5 opens over the page from the address.
