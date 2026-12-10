"use client";

import { useCallback, useEffect } from "react";

import { fillTemplate } from "@/lib/format";

import type { ForecastWords } from "../lib/forecast-words";
import type { Forecast } from "../schemas/forecast-schema";
import type { ForecastQuery } from "./use-forecast-query";

export function useForecastSelection(
  rows: readonly Forecast[] | null,
  query: ForecastQuery,
  words: ForecastWords,
  say: (message: string) => void,
) {
  const wanted = query.cell;
  const found = rows?.find((row) => row.cell.id === wanted) ?? null;
  const selected = found ?? rows?.[0] ?? null;
  const unknown = Boolean(rows?.length) && wanted !== null && !found;
  const { chooseCell } = query;
  useEffect(() => {
    if (unknown) chooseCell(null);
  }, [unknown, chooseCell]);
  const pick = useCallback(
    (row: Forecast) => {
      chooseCell(row.cell.id);
      say(fillTemplate(words.announce.cell, { cell: row.cell.name }));
    },
    [chooseCell, say, words],
  );
  return { selected, pick };
}
// The chosen cell of D8 (D8 §7, §8): ?cell= or the first row; an unknown cell leaves the address quietly; a pick is announced.
