import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";

import type { ComplaintWords } from "../lib/complaints-words";
import type { ComplaintDraft } from "../schemas/complaint-schema";

type ComplaintHeldBannerProps = {
  draft: ComplaintDraft;
  words: ComplaintWords["view"]["draft"];
};

export function ComplaintHeldBanner({
  draft,
  words,
}: ComplaintHeldBannerProps) {
  if (!draft.number_check.mismatches.length) return null;
  return (
    <Banner tone="warning" icon={triangleAlertGlyph} compact>
      <strong className="font-semibold">{words.heldLead}</strong>{" "}
      {words.heldRest}
    </Banner>
  );
}
// The held-back banner above the actions (F8 §8, P61): a figure doesn't match its source, so change it or remove it, then save.
