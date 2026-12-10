"use client";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { RuleRow } from "@/components/ui/rule-row";
import { useFlag } from "@/lib/session";

import { dayTime, fill } from "../lib/verification-figures";
import type { ChangeDetail, Verification } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";

type VerificationMethodCardProps = {
  workspaceId: string;
  change: ChangeDetail;
  verification: Verification | null;
  zone: string;
  words: VerificationWords;
};

function rangeText(
  range: { from: string; to: string } | null,
  zone: string,
  words: VerificationWords,
) {
  if (!range) return words.dash;
  const { method } = words;
  return fill(method.range, {
    from: fill(method.edge, dayTime(range.from, zone)),
    to: fill(method.edge, dayTime(range.to, zone)),
  });
}

function afterOf(change: ChangeDetail, verification: Verification | null) {
  if (verification) return verification.after_range;
  const { done_at: from, after_window_end: to } = change;
  return from && to ? { from, to } : null;
}

function rowsOf(props: VerificationMethodCardProps, field: boolean) {
  const { change, verification, zone, words } = props;
  const { method } = words;
  const before = rangeText(verification?.before_range ?? null, zone, words);
  const after = rangeText(afterOf(change, verification), zone, words);
  return [
    [method.before, fill(method.beforeValue, { range: before })],
    [
      method.after,
      fill(method.afterValue, { range: after, n: change.window_days }),
    ],
    [method.rates, method.ratesValue],
    [method.levels, method.levelsValue],
    [method.minimum, method.minimumValue],
    [method.pass, method.passValue],
    ...(field ? [[method.field, method.fieldValue]] : []),
  ];
}

export function VerificationMethodCard(props: VerificationMethodCardProps) {
  const { method } = props.words;
  const field = useFlag("field", { workspaceId: props.workspaceId });
  const rows = rowsOf(props, field);
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={method.title}>
        <CardHead title={method.title} />
        <dl className="flex flex-col">
          {rows.map(([item, value]) => (
            <RuleRow key={item} described item={item} approver={value} />
          ))}
        </dl>
      </section>
    </Card>
  );
}
// D10's How it was compared (D10 §8): both windows in the zone, the tests for rates and levels, the minimum sample and the pass rule.
