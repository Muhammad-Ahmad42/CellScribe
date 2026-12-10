import { fillTemplate, formatInstantDayWithYear } from "@/lib/format";

import { dayAfterText } from "../lib/plans-view";
import type { PlansWords } from "../lib/plans-words";
import type { Subscription } from "../schemas/plans-schema";
import { PlansBannerLine } from "./plans-banner-line";

type PlansBannersProps = {
  subscription: Subscription | null;
  countedTo: string | null;
  complete: boolean;
  zone: string;
  words: PlansWords["banners"];
};

export function PlansBanners(props: PlansBannersProps) {
  const { subscription, countedTo, complete, zone, words } = props;
  const day = (instant: string) => formatInstantDayWithYear(instant, zone);
  const pilotEnds = subscription?.pilot_ends_at;
  const pending = subscription?.pending_change;
  return (
    <>
      {pilotEnds && subscription?.status === "pilot" ? (
        <PlansBannerLine
          tone="info"
          lead={fillTemplate(words.pilotLead, { date: day(pilotEnds) })}
          body={words.pilotBody}
        />
      ) : null}
      {pending ? (
        <PlansBannerLine
          tone="info"
          lead={words.pendingLead}
          body={fillTemplate(words.pendingBody, {
            plan: pending.plan_name,
            date: day(pending.takes_effect_at),
          })}
        />
      ) : null}
      {subscription?.status === "past_due" ? (
        <PlansBannerLine
          tone="warning"
          lead={words.dueLead}
          body={words.dueBody}
        />
      ) : null}
      {!complete && countedTo ? (
        <PlansBannerLine
          tone="info"
          lead={fillTemplate(words.partialLead, {
            date: dayAfterText(countedTo),
          })}
          body={words.partialBody}
        />
      ) : null}
    </>
  );
}
// J18's banner slot (J18 §4, §8): the pilot's end, a change waiting, a payment due and usage not counted yet.
