"use client";

import { useId } from "react";

import { Icon } from "@/components/ui/icon";
import { circleXGlyph, shieldAlertGlyph } from "@/components/ui/icons";
import { StatCard } from "@/components/ui/stat-card";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { useCan } from "@/lib/session";

import type { OutcomeKey, OutcomeView } from "../lib/overview-view";
import { OverviewLink } from "./overview-link";

const MARKS = {
  quarantined: { glyph: shieldAlertGlyph, className: "text-warning" },
  failed: { glyph: circleXGlyph, className: "text-critical" },
} as const satisfies Partial<
  Record<OutcomeKey, { glyph: typeof circleXGlyph; className: string }>
>;

function markOf(key: OutcomeKey) {
  return key === "quarantined" || key === "failed" ? MARKS[key] : null;
}

export function OutcomeCard({ outcome }: { outcome: OutcomeView }) {
  const nameId = useId();
  const allowed = useCan(outcome.capability);
  const mark = markOf(outcome.key);
  const label = (
    <>
      {mark ? (
        <Icon glyph={mark.glyph} size="sm" className={mark.className} />
      ) : null}
      {outcome.label}
    </>
  );
  const figure = (
    <>
      <span aria-hidden="true">{outcome.count}</span>
      <VisuallyHidden>{outcome.figureName}</VisuallyHidden>
    </>
  );
  return (
    <StatCard as="article" labelId={nameId} label={label} figure={figure}>
      <span className="text-secondary text-text-muted tabular-nums">
        {outcome.meta}
      </span>
      <OverviewLink
        href={outcome.href}
        allowed={allowed}
        name={outcome.linkName}
        className="-ms-3 mt-auto self-start"
      >
        {outcome.link}
      </OverviewLink>
    </StatCard>
  );
}
// One of F1's outcome cards (F1 §4.1, P243): the shared stat card with its mark, the count, the line and the link.
