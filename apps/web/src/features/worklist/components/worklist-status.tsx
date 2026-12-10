"use client";

import { useRowTriage } from "../hooks/use-triage";
import type { WorklistRow } from "../lib/worklist-page-types";
import type { WorklistPageWords } from "../lib/worklist-page-words";
import { statusText } from "../lib/worklist-row-text";

type WorklistStatusProps = {
  row: WorklistRow;
  me: string | null;
  words: WorklistPageWords;
};

export function WorklistStatus({ row, me, words }: WorklistStatusProps) {
  const triage = useRowTriage(row);
  return <>{statusText(triage, me, words.own.status)}</>;
}
// D2's Status (D2 §4): New, "Assigned · you", "Assigned · {name}" or Watching, as the last triage write left it.
