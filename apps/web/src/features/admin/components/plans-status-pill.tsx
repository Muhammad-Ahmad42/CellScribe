import {
  circleCheckGlyph,
  circleXGlyph,
  triangleAlertGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { PlansWords } from "../lib/plans-words";
import type { Subscription } from "../schemas/plans-schema";

type PlansStatusPillProps = {
  status: Subscription["status"];
  words: PlansWords["plan"];
};

export function PlansStatusPill({ status, words }: PlansStatusPillProps) {
  if (status === "active") {
    return (
      <Pill tone="success" icon={circleCheckGlyph}>
        {words.active}
      </Pill>
    );
  }
  if (status === "past_due") {
    return (
      <Pill tone="warning" icon={triangleAlertGlyph}>
        {words.pastDue}
      </Pill>
    );
  }
  if (status === "cancelled") {
    return (
      <Pill tone="critical" icon={circleXGlyph}>
        {words.cancelled}
      </Pill>
    );
  }
  return <Pill tone="outline">{words.pilot}</Pill>;
}
// J18's subscription status (J18 §6, §8): "Active", "Payment due", "Cancelled" or "Pilot", each a word with its icon or outline.
