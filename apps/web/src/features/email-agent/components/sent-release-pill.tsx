import {
  circleCheckGlyph,
  pencilGlyph,
  sendGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { SentRowView } from "../lib/sent-reply-row-view";

type SentReleasePillProps = { release: SentRowView["release"] };

export function SentReleasePill({ release }: SentReleasePillProps) {
  const { key, word } = release;
  if (key === "on_its_own") {
    return (
      <Pill tone="neutral" icon={sendGlyph}>
        {word}
      </Pill>
    );
  }
  return (
    <Pill
      tone="success"
      icon={key === "approved" ? circleCheckGlyph : pencilGlyph}
    >
      {word}
    </Pill>
  );
}
// A sent reply's release as a pill (F6 §8): neutral with a send icon, or success with a check or a pencil, always with its word.
