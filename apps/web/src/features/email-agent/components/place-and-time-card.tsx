import { useId } from "react";

import { Card } from "@/components/ui/card";

import { rangeText, windowText } from "../lib/complaint-text";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";

type PlaceAndTimeCardProps = { complaint: Complaint; words: ComplaintWords };

export function PlaceAndTimeCard({ complaint, words }: PlaceAndTimeCardProps) {
  const headingId = useId();
  const { place: text, time } = words.view;
  const { place, coverage } = complaint;
  const rows: [string, string][] = [
    [text.place, place.text],
    [text.matched, words.methods[place.method]],
    [text.when, windowText(complaint.window, time)],
    [text.checked, rangeText(coverage.days_checked, time) ?? words.dash],
  ];
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {text.title}
        </h2>
        <dl className="flex flex-col gap-2 text-secondary">
          {rows.map(([term, detail]) => (
            <div key={term} className="flex flex-col">
              <dt className="text-text-muted">{term}</dt>
              <dd className="wrap-anywhere tabular-nums">{detail}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Card>
  );
}
// F8's place and time card (F8 §4.2), built like F5's Recipients card: the place, how it matched, the window and the days checked.
