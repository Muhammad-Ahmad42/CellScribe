"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { fillTemplate, zoneOffset } from "@/lib/format";
import type { ZoneClock } from "@/lib/format";
import type { ReadView } from "@/lib/reads";

import type { OverviewWords } from "../lib/overview-words";
import { outcomesOf } from "../lib/overview-view";
import type { EmailSummary } from "../schemas/email-summary-schema";
import { OutcomeCard } from "./outcome-card";
import { OutcomesSkeleton } from "./outcomes-skeleton";

type OutcomesSectionProps = {
  workspaceId: string;
  day: string;
  clock: ZoneClock;
  words: OverviewWords;
  access: AccessWords;
  summary: ReadView<EmailSummary>;
};

export function OutcomesSection(props: OutcomesSectionProps) {
  const { workspaceId, day, clock, words, access, summary } = props;
  const headingId = useId();
  const { resource, retry } = summary;
  const { zone, now } = clock;
  const hint = fillTemplate(words.outcomes.hint, {
    zone,
    offset: zoneOffset(zone, now),
  });
  const data = resource.data;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h2 id={headingId} className="text-section-heading ground-text">
          {words.outcomes.heading}
        </h2>
        <span className="text-meta text-text-muted ground-text">{hint}</span>
      </div>
      {resource.status === "error" ? (
        <PartError
          title={words.error}
          error={resource.error}
          access={access}
          onRetry={retry}
        />
      ) : data ? (
        <div className="grid grid-fit-kpi-grid gap-4">
          {outcomesOf(data, words, { workspaceId, day, zone }).map(
            (outcome) => (
              <OutcomeCard key={outcome.key} outcome={outcome} />
            ),
          )}
        </div>
      ) : (
        <OutcomesSkeleton />
      )}
    </section>
  );
}
// F1's Today's outcomes (F1 §4): the heading with the zone hint, then four outcome cards in an auto-fit grid; its own error and skeleton.
