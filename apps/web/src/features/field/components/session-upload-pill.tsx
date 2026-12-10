import { circleCheckGlyph, rotateCwGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { FieldSession } from "../schemas/field-session-schema";
import type { SessionWords } from "../lib/session-words";

type SessionUploadPillProps = {
  state: FieldSession["upload"]["state"];
  words: SessionWords["upload"];
  ground?: boolean;
};

export function SessionUploadPill({
  state,
  words,
  ground,
}: SessionUploadPillProps) {
  if (state === "receiving") {
    return (
      <Pill tone="neutral" icon={rotateCwGlyph} ground={ground}>
        {words.receiving}
      </Pill>
    );
  }
  return (
    <Pill tone="success" icon={circleCheckGlyph} ground={ground}>
      {words.complete}
    </Pill>
  );
}
// The upload pill (K14 §8): "Uploaded" in success with a check, or "Arriving" in neutral, an icon and a word.
