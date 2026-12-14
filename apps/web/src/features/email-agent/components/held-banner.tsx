import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate } from "@/lib/format";

import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";

type HeldBannerProps = {
  check: Reply["draft"]["number_check"];
  words: ReplyWords["draft"];
};

export function HeldBanner({ check, words }: HeldBannerProps) {
  if (!check.mismatches.length) return null;
  const held = check.mismatches.map(({ figure, source_value }) =>
    fillTemplate(words.heldOne, { figure, source: source_value ?? "—" }),
  );
  return (
    <Banner tone="warning" icon={triangleAlertGlyph} compact>
      <strong className="font-semibold">{words.heldLead}</strong>{" "}
      {[
        fillTemplate(words.held, {
          matched: check.matched,
          total: check.total,
        }),
        ...held,
      ].join(" ")}
    </Banner>
  );
}
// The held-back banner above the actions (F5 §8, P61): how many figures match, and one "Held back" sentence per mismatch.
