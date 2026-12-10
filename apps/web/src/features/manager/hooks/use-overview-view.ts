"use client";

import { parseAsStringLiteral, useQueryState } from "nuqs";

export type OverviewView = "cards" | "table";

const VIEW = parseAsStringLiteral(["table"] as const);

export function useOverviewView(): [
  OverviewView,
  (view: OverviewView) => void,
] {
  const [view, set] = useQueryState("view", VIEW);
  return [
    view ?? "cards",
    (next) => void set(next === "cards" ? null : next, { history: "replace" }),
  ];
}
// H1's address (H1 §7): ?view=table for the table view, left out for the cards.
