"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { TextButton } from "@/components/ui/text-button";

import { cellsText, cellsTip } from "../lib/changes-text";
import type { ChangesWords } from "../lib/changes-words";
import type { ChangeRow } from "../schemas/changes-schema";

type ChangesCellsCellProps = { row: ChangeRow; words: ChangesWords };

export function ChangesCellsCell({ row, words }: ChangesCellsCellProps) {
  const text = cellsText(row, words);
  const tip = cellsTip(row, words);
  if (!tip) return <span className="tabular-nums">{text}</span>;
  return (
    <Tooltip content={tip}>
      <TextButton tone="hint">{text}</TextButton>
    </Tooltip>
  );
}
// A change's cells (D9 §6): one cell by name, or "23 cells" with a tooltip listing ten names and "and 13 more".
