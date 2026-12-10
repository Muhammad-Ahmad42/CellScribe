import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { SharedWords } from "../lib/worklist-words";

type NotEnoughDataPillProps = { words: SharedWords; className?: string };

export function NotEnoughDataPill(props: NotEnoughDataPillProps) {
  return (
    <Pill tone="outline" icon={statusUnknownGlyph} className={props.className}>
      {props.words.notEnoughData}
    </Pill>
  );
}
// A row without a likely cause (D1, E6): the outline pill with the dashed circle, "Not enough data".
