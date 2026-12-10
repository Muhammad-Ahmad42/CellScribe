import { checkGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { SeverityPill } from "@/components/ui/severity-pill";

import type { CellState } from "../lib/cell-page-types";

type CellPageStatePillProps = {
  state: CellState;
  words: Readonly<Record<CellState, string>>;
  ground?: boolean;
  size?: "sm" | "md";
};

export function CellPageStatePill({
  state,
  words,
  ground = true,
  size,
}: CellPageStatePillProps) {
  if (state === "normal") {
    return (
      <Pill tone="success" icon={checkGlyph} ground={ground} size={size}>
        {words.normal}
      </Pill>
    );
  }
  if (state === "no_data") {
    return (
      <Pill tone="outline" size={size}>
        {words.no_data}
      </Pill>
    );
  }
  return (
    <SeverityPill severity={state} words={words} ground={ground} size={size} />
  );
}
// A cell's state (D5 §8, Q2): Critical, Major or Minor with their icons, "Within normal" with a check, "No data" in outline.
