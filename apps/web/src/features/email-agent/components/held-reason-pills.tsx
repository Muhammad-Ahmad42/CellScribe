import { Pill } from "@/components/ui/pill";
import { fillTemplate } from "@/lib/format";

import { reasonLook } from "../lib/hold-reasons";
import type { QuarantineWords } from "../lib/quarantine-words";
import type { HoldReason } from "../schemas/quarantine-schema";

type HeldReasonPillsProps = {
  reasons: readonly HoldReason[];
  words: QuarantineWords;
  limit?: number;
};

export function HeldReasonPills({
  reasons,
  words,
  limit = 2,
}: HeldReasonPillsProps) {
  const hidden = reasons.length - limit;
  return (
    <span className="flex flex-wrap items-center gap-mark-row">
      {reasons.slice(0, limit).map((reason) => {
        const { tone, icon } = reasonLook(reason);
        return (
          <Pill key={reason} size="sm" tone={tone} icon={icon}>
            {words.reasons[reason]}
          </Pill>
        );
      })}
      {hidden > 0 ? (
        <span className="text-mark text-text-muted">
          {fillTemplate(words.card.more, { count: hidden })}
        </span>
      ) : null}
    </span>
  );
}
// A held email's reasons on its card (F7 §4.1): up to two small Pills with the icon and the word, then "+n more" in Mist.
