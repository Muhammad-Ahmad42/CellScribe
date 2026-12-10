import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import type { PlansWords } from "../lib/plans-words";
import type { Subscription } from "../schemas/plans-schema";
import { LimitRow } from "./limit-row";

type LimitsCardProps = {
  limits: Subscription["limits"];
  words: PlansWords["limits"];
};

export function LimitsCard({ limits, words }: LimitsCardProps) {
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-label={words.title}>
        <CardHead title={words.title} />
        <ul className="flex flex-col">
          {limits.map((limit) => (
            <LimitRow key={limit.id} limit={limit} words={words} />
          ))}
        </ul>
      </section>
    </Card>
  );
}
// J18's Feature limits card (J18 §4): one row per limit with its used and limit text and a meter for a numeric one.
