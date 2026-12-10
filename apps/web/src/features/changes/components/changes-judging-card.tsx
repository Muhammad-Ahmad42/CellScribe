"use client";

import { useId } from "react";

import { Banner } from "@/components/ui/banner";
import { Card } from "@/components/ui/card";
import { infoGlyph } from "@/components/ui/icons";
import { RuleRow } from "@/components/ui/rule-row";
import { useFlag } from "@/lib/session";

import type { ChangesWords } from "../lib/changes-words";

type ChangesJudgingCardProps = { words: ChangesWords; className?: string };

const RULES = ["before", "after", "rates", "levels", "few"] as const;

export function ChangesJudgingCard({
  words,
  className,
}: ChangesJudgingCardProps) {
  const titleId = useId();
  const field = useFlag("field");
  const { judging } = words;
  return (
    <Card asChild padding="side" className={className}>
      <aside aria-labelledby={titleId} className="flex flex-col gap-rule-row">
        <h2 id={titleId} className="text-card-heading">
          {judging.title}
        </h2>
        <p className="text-secondary text-text-muted">{judging.line}</p>
        <dl>
          {RULES.map((rule) => (
            <RuleRow
              key={rule}
              described
              item={judging.rules[rule]}
              approver={judging.rules[`${rule}Value`]}
            />
          ))}
        </dl>
        <Banner tone="info" compact icon={infoGlyph}>
          <p>
            <strong>{judging.pass}</strong> {judging.passRule}
          </p>
          {field ? <p>{judging.field}</p> : null}
        </Banner>
        <p className="text-meta text-text-muted">{judging.foot}</p>
      </aside>
    </Card>
  );
}
// D9's side card (D9 §4, §8): how a change is judged, five rule rows, the pass rule with the field line in V1, and the foot.
