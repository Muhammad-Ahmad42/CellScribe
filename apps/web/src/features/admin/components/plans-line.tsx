import type { ReactNode } from "react";

import { RuleRow } from "@/components/ui/rule-row";

const STACKS =
  "max-tablet:flex-col max-tablet:gap-1 max-tablet:[&>dd]:text-start";

type PlansLineProps = { item: string; value: ReactNode };

export function PlansLine({ item, value }: PlansLineProps) {
  return (
    <RuleRow
      described
      className={STACKS}
      item={item}
      approver={<span className="tabular-nums">{value}</span>}
    />
  );
}
// One label and value row of J18's cards (J18 §10): side by side, label over value on a phone, figures tabular.
