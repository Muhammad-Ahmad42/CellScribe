import type { ReactNode } from "react";

import { RuleRow } from "@/components/ui/rule-row";

const STACKS =
  "max-tablet:flex-col max-tablet:gap-1 max-tablet:[&>dd]:text-start";

type DeploymentLineProps = { item: string; value: ReactNode };

export function DeploymentLine({ item, value }: DeploymentLineProps) {
  return <RuleRow described className={STACKS} item={item} approver={value} />;
}
// One label and value row of J17's cards (J17 §10): side by side, label over value on a phone.
