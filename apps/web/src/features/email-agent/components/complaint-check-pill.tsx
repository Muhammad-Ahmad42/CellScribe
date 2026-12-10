import { circleCheckGlyph, triangleAlertGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { pluralTemplate } from "@/lib/format";

import type { ComplaintWords } from "../lib/complaints-words";
import type { ComplaintDraft } from "../schemas/complaint-schema";

type ComplaintCheckPillProps = {
  draft: ComplaintDraft;
  words: ComplaintWords["view"]["draft"];
};

export function ComplaintCheckPill({ draft, words }: ComplaintCheckPillProps) {
  const { matched, total, mismatches } = draft.number_check;
  if (mismatches.length) {
    return (
      <Pill tone="warning" icon={triangleAlertGlyph}>
        {pluralTemplate(words.held, mismatches.length)}
      </Pill>
    );
  }
  if (total === 0) return null;
  return (
    <Pill tone="success" icon={circleCheckGlyph}>
      {pluralTemplate(words.match, total, { matched, total })}
    </Pill>
  );
}
// The draft's number check as a Pill (F8 §8): "1 of 1 figure matches", or how many figures don't match; none when it holds no figure.
