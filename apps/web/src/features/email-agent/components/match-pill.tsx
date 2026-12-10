import { circleCheckGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";

type MatchPillProps = {
  check: Reply["draft"]["number_check"];
  words: ReplyWords["draft"];
};

export function MatchPill({ check, words }: MatchPillProps) {
  const { matched, total, mismatches } = check;
  if (total === 0) return null;
  const match = fillTemplate(words.match, { matched, total });
  return mismatches.length ? (
    <Pill tone="warning" icon={triangleAlertGlyph}>
      {match}
    </Pill>
  ) : (
    <Pill tone="success" icon={circleCheckGlyph}>
      {match}
    </Pill>
  );
}
// The draft's number check as a pill (F5 §8): success or warning with its icon, and none for a reply that holds no figure.
