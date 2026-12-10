"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { Confidence } from "@/components/ui/confidence";
import { fillTemplate } from "@/lib/format";

import type { RunWords } from "../lib/run-words";
import type { AgentRun } from "../schemas/agent-run-schema";

type TypeFieldsCardProps = { run: AgentRun; words: RunWords };

function rows(fields: NonNullable<AgentRun["fields"]>, words: RunWords) {
  const none = words.fields.none;
  const list = (items: readonly string[]) =>
    items.length ? items.join(", ") : none;
  return [
    [words.fields.cells, fields.cells?.label ?? none],
    [words.fields.dates, fields.dates?.label ?? none],
    [words.fields.kpis, list(fields.kpis)],
    [words.fields.places, list(fields.places)],
  ] as const;
}

export function TypeFieldsCard({ run, words }: TypeFieldsCardProps) {
  const headingId = useId();
  const { classification, fields } = run;
  const sure = classification.confidence;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {words.fields.title}
        </h2>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span className="font-medium">
            {words.emailTypes[classification.email_type]}
          </span>
          {sure ? (
            <Confidence value={sure.pct}>
              {fillTemplate(words.fields.confidence, { ...sure })}
            </Confidence>
          ) : null}
        </div>
        <span className="text-meta text-text-muted">
          {fillTemplate(words.fields.floor, {
            floor: classification.floor_pct,
          })}
        </span>
        {fields ? (
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-meta-list gap-y-2 text-secondary">
            {rows(fields, words).map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="text-text-muted">{label}</dt>
                <dd className="m-0 wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-secondary text-text-muted">
            {words.fields.notExtracted}
          </p>
        )}
      </section>
    </Card>
  );
}
// F3's type and fields (F3 §4.1, §8): the type with its confidence, the floor under which it asks, and the cells, dates, KPIs and places.
