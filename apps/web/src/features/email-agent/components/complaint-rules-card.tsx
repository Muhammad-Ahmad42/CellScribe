import { useId } from "react";

import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { circleAlertGlyph } from "@/components/ui/icons";
import { RuleRow } from "@/components/ui/rule-row";
import { fillTemplate } from "@/lib/format";

import type { ComplaintWords } from "../lib/complaints-words";

type ComplaintRulesCardProps = {
  words: ComplaintWords;
  approver: string | null;
};

export const RULES_SIDE =
  "min-w-0 grow basis-split-side wide:max-w-list-side-wide";

export function ComplaintRulesCard({
  words,
  approver,
}: ComplaintRulesCardProps) {
  const headingId = useId();
  const { side } = words;
  const replies = approver
    ? fillTemplate(side.approves, { approver })
    : words.dash;
  const rows: [string, string][] = [
    [side.customer, side.customerValue],
    [side.place, side.placeValue],
    [side.checks, side.checksValue],
    [side.replies, replies],
  ];
  return (
    <Card
      asChild
      padding="screen"
      className={`${RULES_SIDE} flex flex-col gap-card-tight`}
    >
      <aside aria-labelledby={headingId}>
        <div className="flex flex-col gap-stack-text">
          <h2 id={headingId} className="text-card-heading">
            {side.title}
          </h2>
          <span className="text-meta text-text-muted">{side.line}</span>
        </div>
        <dl className="flex flex-col">
          {rows.map(([item, value]) => (
            <RuleRow described key={item} item={item} approver={value} />
          ))}
        </dl>
        <Banner tone="info" icon={circleAlertGlyph} compact>
          {side.note}
        </Banner>
      </aside>
    </Card>
  );
}
// F8's side card (F8 §4.1): how complaints are handled, four rule rows and the banner saying nothing goes back until it is approved.
