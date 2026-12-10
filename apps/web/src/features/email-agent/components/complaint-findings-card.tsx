"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { statusUnknownGlyph } from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { fillTemplate, pluralTemplate } from "@/lib/format";

import { rangeText } from "../lib/complaint-text";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";
import { ComplaintVerdictPill } from "./complaint-verdict-pill";

type ComplaintFindingsCardProps = {
  complaint: Complaint;
  words: ComplaintWords;
};

export function ComplaintFindingsCard({
  complaint,
  words,
}: ComplaintFindingsCardProps) {
  const headingId = useId();
  const { findings, time } = words.view;
  const { verdict, place, cells, coverage } = complaint;
  const notMatched = place.method === "none";
  const days = rangeText(coverage.days_checked, time);
  const count = pluralTemplate(findings.cells, cells.length);
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={headingId} className="text-card-heading">
            {findings.title}
          </h2>
          {verdict ? (
            <ComplaintVerdictPill verdict={verdict} words={words} />
          ) : null}
        </div>
        {notMatched ? (
          <p>{fillTemplate(findings.notMatched, { place: place.text })}</p>
        ) : complaint.findings.summary ? (
          <p>{complaint.findings.summary}</p>
        ) : null}
        {complaint.findings.not_enough_data ? (
          <div className="flex flex-col items-start gap-1">
            <Pill tone="outline" icon={statusUnknownGlyph}>
              {findings.notEnough}
            </Pill>
            <span className="text-meta text-text-muted">
              {complaint.findings.not_enough_data}
            </span>
          </div>
        ) : null}
        {days && !notMatched ? (
          <span className="text-meta text-text-muted tabular-nums">
            {fillTemplate(findings.checked, { days, cells: count })}
          </span>
        ) : null}
      </section>
    </Card>
  );
}
// What CellScribe found (F8 §4.2): the verdict, the summary in a sentence, what the files can't confirm, and the days and cells checked.
