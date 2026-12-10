import { octagonAlertGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { CellPageWords } from "../lib/cell-page-words";

type CellPageCongestionProps = {
  state: "normal" | "busy" | "congested";
  words: CellPageWords["capacity"];
};

export function CellPageCongestion({ state, words }: CellPageCongestionProps) {
  if (state === "congested") {
    return (
      <Pill tone="critical" icon={octagonAlertGlyph} size="sm" ground>
        {words.congested}
      </Pill>
    );
  }
  if (state === "busy") {
    return (
      <Pill tone="warning" icon={triangleAlertGlyph} size="sm" ground>
        {words.busy}
      </Pill>
    );
  }
  return <span>{words.normal}</span>;
}
// A congestion state, as D8 draws it (D8 §8, Q4): Congested and Busy as pills with their icons, Normal as a plain word.
