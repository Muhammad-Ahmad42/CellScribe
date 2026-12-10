import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { ReplyWords } from "../lib/reply-words";

export function DraftChanged({ words }: { words: ReplyWords["editor"] }) {
  return (
    <Banner tone="warning" icon={triangleAlertGlyph} compact role="alert">
      <strong className="font-semibold">{words.changedLead}</strong>{" "}
      {words.changedDecide}
    </Banner>
  );
}
// The changed banner in the draft card (F5 §8): the reply moved on since it was shown, so it must be reviewed before a decision.
