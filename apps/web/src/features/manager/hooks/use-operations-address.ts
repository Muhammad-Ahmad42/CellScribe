"use client";

import { operationsPeriodValues } from "@cellscribe/contracts";
import { parseAsStringLiteral, useQueryState } from "nuqs";

import type { OperationsPeriod } from "../schemas/operations-schema";

export type OperationsView = "chart" | "table";

export const DEFAULT_PERIOD: OperationsPeriod = "14d";

const PERIOD = parseAsStringLiteral(operationsPeriodValues);
const VIEW = parseAsStringLiteral(["table"] as const);

export function useOperationsPeriod(): [
  OperationsPeriod,
  (period: OperationsPeriod) => void,
] {
  const [period, set] = useQueryState("period", PERIOD);
  return [
    period ?? DEFAULT_PERIOD,
    (next) =>
      void set(next === DEFAULT_PERIOD ? null : next, { history: "replace" }),
  ];
}

export function useOperationsView(): [
  OperationsView,
  (view: OperationsView) => void,
] {
  const [view, set] = useQueryState("view", VIEW);
  return [
    view ?? "chart",
    (next) => void set(next === "chart" ? null : next, { history: "replace" }),
  ];
}
// H3's address (H3 §6, §7): ?period= with 14 days left out, ?view=table for the data-health table.
