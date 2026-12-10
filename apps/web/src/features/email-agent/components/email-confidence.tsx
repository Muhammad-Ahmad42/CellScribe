import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import type { EmailRowView } from "../lib/email-row-view";

type EmailConfidenceProps = {
  confidence: EmailRowView["confidence"];
  dash: string;
};

export function EmailConfidence({ confidence, dash }: EmailConfidenceProps) {
  if (confidence.text) return <span>{confidence.text}</span>;
  return (
    <DeferredTooltip content={confidence.reason}>
      <span
        role="img"
        tabIndex={0}
        aria-label={confidence.reason}
        className="rounded-sm text-text-muted focus-visible:focus-ring"
      >
        {dash}
      </span>
    </DeferredTooltip>
  );
}
// A missing confidence (F2 §8): a dash with its reason in a tooltip and in the cell's accessible name, never 0.
