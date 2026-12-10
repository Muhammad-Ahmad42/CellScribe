"use client";

import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { displayName } from "@/lib/format";

import { dayTime, fill, longDayTime } from "../lib/verification-figures";
import type { ChangeDetail } from "../lib/verification-types";
import type { VerificationWords } from "../lib/verification-words";
import { VerificationCellName } from "./verification-cell-name";

type ChangeDetailFactsCardProps = {
  workspaceId: string;
  change: ChangeDetail;
  zone: string;
  words: VerificationWords;
};

const SHOWN = 10;

function registeredText(
  change: ChangeDetail,
  zone: string,
  words: VerificationWords,
) {
  const at = dayTime(change.registered_at, zone);
  if (change.origin === "email" || !change.registered_by) {
    return fill(words.facts.fromEmail, at);
  }
  return fill(words.facts.byPerson, {
    ...at,
    name: displayName(change.registered_by.name),
  });
}

function factRows(
  change: ChangeDetail,
  zone: string,
  words: VerificationWords,
) {
  const { facts } = words;
  const when = change.done_at ?? change.planned_at;
  const end = change.after_window_end;
  return [
    [
      change.done_at ? facts.done : facts.planned,
      when ? fill(facts.dayTime, longDayTime(when, zone)) : words.dash,
    ],
    [
      facts.window,
      end
        ? fill(facts.windowValue, {
            n: change.window_days,
            ...dayTime(end, zone),
          })
        : words.dash,
    ],
    [
      facts.rollback,
      change.rollback ? displayName(change.rollback) : facts.noRollback,
    ],
    [
      facts.reference,
      change.ticket_ref
        ? displayName(change.ticket_ref)
        : `${words.dash} ${facts.noReference}`,
    ],
    [facts.registered, registeredText(change, zone, words)],
  ] as const;
}

function line(label: string, value: ReactNode) {
  return (
    <div key={label} className="flex flex-col gap-stack-tight">
      <dt className="text-meta text-text-muted">{label}</dt>
      <dd className="text-secondary tabular-nums">{value}</dd>
    </div>
  );
}

export function ChangeDetailFactsCard(props: ChangeDetailFactsCardProps) {
  const { workspaceId, change, zone, words } = props;
  const [all, setAll] = useState(false);
  const cells = all ? change.cells : change.cells.slice(0, SHOWN);
  const more = change.cells.length > SHOWN;
  const names = (
    <span className="flex flex-wrap gap-x-3 gap-y-1">
      {cells.map((cell) => (
        <VerificationCellName key={cell.id} {...{ workspaceId, cell, words }} />
      ))}
    </span>
  );
  return (
    <Card asChild padding="screen" className="flex flex-col gap-card-loose">
      <section aria-label={words.facts.title}>
        <CardHead title={words.facts.title} />
        <dl className="flex flex-col gap-3">
          {line(words.facts.what, displayName(change.summary))}
          {line(words.facts.cells, names)}
          {factRows(change, zone, words).map(([label, value]) =>
            line(label, value),
          )}
        </dl>
        {more ? (
          <Button
            kind="tertiary"
            size="sm"
            className="-ms-3 self-start"
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all
              ? words.facts.showFewer
              : fill(words.facts.showAll, { count: change.cell_count })}
          </Button>
        ) : null}
      </section>
    </Card>
  );
}
// D10's The change (D10 §8): what, its cells ten at a time with Show all, done, window, rollback plan, reference and who registered it.
