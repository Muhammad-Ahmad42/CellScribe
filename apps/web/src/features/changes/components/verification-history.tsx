"use client";

import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Pill } from "@/components/ui/pill";

import { dayTime, fill } from "../lib/verification-figures";
import type { ChangeDetail, VerificationRef } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationVerdictPill } from "./verification-verdict-pill";

type VerificationHistoryProps = {
  change: ChangeDetail;
  shownId: string | null;
  zone: string;
  words: VerificationWords;
  onOpen: (id: string | null) => void;
};

function historyRow(
  ref: VerificationRef,
  props: VerificationHistoryProps,
  latest: string | undefined,
) {
  const { shownId, zone, words } = props;
  const current = ref.id === shownId;
  const when = dayTime(ref.decided_at, zone);
  const verdict = words.states[ref.verdict];
  return (
    <li key={ref.id} className="border-t border-border py-2 first:border-t-0">
      <button
        type="button"
        aria-current={current || undefined}
        aria-label={fill(words.history.row, { verdict, ...when })}
        className="flex w-full flex-wrap items-center gap-2 rounded-sm text-start text-secondary focus-visible:focus-ring"
        onClick={() => props.onOpen(ref.id === latest ? null : ref.id)}
      >
        <VerificationVerdictPill state={ref.verdict} words={words} />
        <span className="tabular-nums">{fill(words.method.edge, when)}</span>
        {ref.accepted ? (
          <span className="text-text-muted">{words.history.accepted}</span>
        ) : null}
        {current ? (
          <Pill size="sm" tone="primary">
            {words.history.current}
          </Pill>
        ) : null}
      </button>
    </li>
  );
}

export function VerificationHistory(props: VerificationHistoryProps) {
  const { change, words } = props;
  if (change.verifications.length < 2) return null;
  const latest = change.verifications[0]?.id;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={words.history.title}>
        <CardHead title={words.history.title} />
        <ul className="flex flex-col">
          {change.verifications.map((ref) => historyRow(ref, props, latest))}
        </ul>
      </section>
    </Card>
  );
}
// D10's Verdicts for this change (D10 §4, §7): one row per verdict, newest first, the one shown marked, each opening ?verification=.
