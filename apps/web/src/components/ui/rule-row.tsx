import type { HTMLAttributes, ReactNode } from "react";

import { tv } from "@/lib/styling/variants";

const ruleRow = tv({
  base: "flex justify-between gap-3 border-t border-border py-rule-row text-secondary first:border-t-0",
});

type RuleRowProps = HTMLAttributes<HTMLDivElement> & {
  item: ReactNode;
  approver: ReactNode;
  described?: boolean;
};

export function RuleRow({
  item,
  approver,
  described = false,
  className,
  ...rest
}: RuleRowProps) {
  const Term = described ? "dt" : "span";
  const Detail = described ? "dd" : "span";
  return (
    <div className={ruleRow({ className })} {...rest}>
      <Term>{item}</Term>
      <Detail className="text-end text-text-muted">{approver}</Detail>
    </div>
  );
}
// The RuleRow (rule): one row of who approves what, the item at the start and the approver at the end; dt and dd inside a dl.
