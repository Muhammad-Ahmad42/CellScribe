import { formatInstantDayWithYear } from "@/lib/format";

import { periodLine, priceLine } from "../lib/plans-view";
import type { PlansWords } from "../lib/plans-words";
import type { Subscription } from "../schemas/plans-schema";
import { PlansLine } from "./plans-line";
import { PlansStatusPill } from "./plans-status-pill";
import { Pill } from "@/components/ui/pill";

type PlanRowsProps = {
  subscription: Subscription;
  zone: string;
  words: PlansWords["plan"];
};

function endLine(
  subscription: Subscription,
  zone: string,
  words: PlansWords["plan"],
) {
  const day = (instant: string) => formatInstantDayWithYear(instant, zone);
  if (subscription.status === "pilot" && subscription.pilot_ends_at) {
    return { item: words.pilotEnds, value: day(subscription.pilot_ends_at) };
  }
  const renews = subscription.renews_at;
  return {
    item: words.renews,
    value: renews ? day(renews) : words.notRenewing,
  };
}

export function PlanRows({ subscription, zone, words }: PlanRowsProps) {
  const { plan } = subscription;
  const end = endLine(subscription, zone, words);
  const name = (
    <span className="inline-flex flex-wrap items-center justify-end gap-2">
      {plan.name}
      {plan.kind === "invoice" ? (
        <Pill tone="outline">{words.invoice}</Pill>
      ) : null}
    </span>
  );
  return (
    <dl className="flex flex-col">
      <PlansLine item={words.plan} value={name} />
      <PlansLine
        item={words.status}
        value={<PlansStatusPill status={subscription.status} words={words} />}
      />
      <PlansLine
        item={words.period}
        value={periodLine(subscription.period, zone, words)}
      />
      <PlansLine item={end.item} value={end.value} />
      <PlansLine item={words.price} value={priceLine(plan.price, words)} />
    </dl>
  );
}
// J18's plan rows (J18 §4, §8): the plan, its status, the billing period, when it renews or ends, and the price.
