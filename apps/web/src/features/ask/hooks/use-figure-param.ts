"use client";

import { parseAsString, useQueryState } from "nuqs";
import { useEffect } from "react";

import type { QuestionEntry } from "../store/ask-store";

export function useFigureParam(entries: readonly QuestionEntry[]) {
  const [figure, setFigure] = useQueryState("figure", parseAsString);
  const held = entries.some((entry) =>
    entry.answer?.facts.some((fact) => fact.id === figure),
  );
  useEffect(() => {
    if (figure && !held) void setFigure(null, { history: "replace" });
  }, [figure, held, setFigure]);
  return (factId: string) => void setFigure(factId, { history: "push" });
}
// D11's ?figure= (D11 §8, O5): a figure or a source row sets it; a fact no longer held after a reload leaves the address unopened.
