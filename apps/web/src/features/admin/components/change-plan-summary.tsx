import {
  formatCount,
  formatInstantDayWithYear,
  fillTemplate,
} from "@/lib/format";

import { priceLine } from "../lib/plans-view";
import type { PlansWords } from "../lib/plans-words";
import type { PlanOffer } from "../schemas/plans-schema";
import { PlansLine } from "./plans-line";

type ChangePlanSummaryProps = {
  offer: PlanOffer;
  zone: string;
  plan: PlansWords["plan"];
  words: PlansWords["panel"];
};

export function ChangePlanSummary({
  offer,
  zone,
  plan,
  words,
}: ChangePlanSummaryProps) {
  const limit =
    offer.cell_limit === null
      ? words.noLimit
      : fillTemplate(words.cells, { count: formatCount(offer.cell_limit) });
  return (
    <dl aria-live="polite" className="flex flex-col">
      <PlansLine item={words.price} value={priceLine(offer.price, plan)} />
      <PlansLine item={words.cellLimit} value={limit} />
      <PlansLine
        item={words.takesEffect}
        value={formatInstantDayWithYear(offer.takes_effect_at, zone)}
      />
    </dl>
  );
}
// J18's summary of a chosen plan (J18 §4, J18-Q4): its price, its cell limit and when it takes effect, shown before the button.
