import {
  circleCheckGlyph,
  minusGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import type { DraftState } from "../lib/column-map-targets";
import type { FileFormatsWords } from "../lib/file-formats-words";

type ColumnStatePillProps = {
  state: DraftState;
  mappedIn: number | null;
  words: FileFormatsWords["states"];
};

export function ColumnStatePill({
  state,
  mappedIn,
  words,
}: ColumnStatePillProps) {
  if (state === "mapped") {
    return (
      <Pill tone="success" icon={circleCheckGlyph}>
        {words.mapped}
      </Pill>
    );
  }
  if (state === "ignored") {
    return (
      <Pill tone="neutral" icon={minusGlyph}>
        {words.ignored}
      </Pill>
    );
  }
  const missing = state === "not_in_file";
  return (
    <span className="flex flex-col items-start gap-1">
      <Pill tone="warning" icon={triangleAlertGlyph}>
        {missing ? words.notInFile : words.notMapped}
      </Pill>
      {missing && mappedIn !== null ? (
        <span className="text-meta text-text-muted">
          {fillTemplate(words.mappedIn, { version: mappedIn })}
        </span>
      ) : null}
    </span>
  );
}
// A column's pill on J8 (J8 §8): mapped, not mapped, ignored, or not in this file with the version that mapped it; an icon and a word.
