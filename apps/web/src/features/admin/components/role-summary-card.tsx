import { type ReactNode, useId } from "react";

import { Card } from "@/components/ui/card";
import { RuleRow } from "@/components/ui/rule-row";
import { fillTemplate } from "@/lib/format";

import type { RolesWords } from "../lib/roles-words";

type SummaryLine = { key: string; label: string; can: string; cannot: string };

type RoleSummaryCardProps = {
  words: RolesWords;
  lines: readonly SummaryLine[] | null;
  skeleton?: ReactNode;
};

const STACKS =
  "max-tablet:flex-col max-tablet:gap-1 max-tablet:[&>dd]:text-start";

export function RoleSummaryCard({
  words,
  lines,
  skeleton,
}: RoleSummaryCardProps) {
  const headingId = useId();
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-tight">
      <section aria-labelledby={headingId} aria-busy={lines ? undefined : true}>
        <div className="flex flex-col gap-stack-text">
          <h2 id={headingId} className="text-card-heading">
            {words.summaryTitle}
          </h2>
          <span className="text-meta text-text-muted">{words.summaryLine}</span>
        </div>
        {lines ? (
          <dl className="flex flex-col">
            {lines.map((line) => (
              <RuleRow
                described
                key={line.key}
                className={STACKS}
                item={
                  <span className="font-medium text-text">{line.label}</span>
                }
                approver={
                  <>
                    <span className="block">
                      {fillTemplate(words.can, { can: line.can })}
                    </span>
                    <span className="block">
                      {fillTemplate(words.cannot, { cannot: line.cannot })}
                    </span>
                  </>
                }
              />
            ))}
          </dl>
        ) : (
          skeleton
        )}
      </section>
    </Card>
  );
}
// J4's role summary (J4 §4) in E7's side-card form: one rule row per role, "Can" and "Can't" at the end, stacked on a phone.
