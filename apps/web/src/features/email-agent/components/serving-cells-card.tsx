import { useId } from "react";

import { Card } from "@/components/ui/card";

import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";
import { ServingCellRow } from "./serving-cell-row";

type ServingCellsCardProps = { complaint: Complaint; words: ComplaintWords };

export function ServingCellsCard({ complaint, words }: ServingCellsCardProps) {
  const headingId = useId();
  const { cells, findings } = words.view;
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {cells.title}
        </h2>
        {complaint.cells.length ? (
          <ul className="m-0 flex list-none flex-col p-0">
            {complaint.cells.map((cell) => (
              <ServingCellRow key={cell.id} cell={cell} words={words} />
            ))}
          </ul>
        ) : (
          <span className="text-secondary text-text-muted">
            {findings.none}
          </span>
        )}
        <div className="flex flex-col gap-1 border-t border-border pt-3 text-secondary">
          <span>{complaint.outage_check.result_label}</span>
          <span className="text-meta text-text-muted">{cells.outages}</span>
        </div>
      </section>
    </Card>
  );
}
// F8's serving cells card (F8 §4.2): one row for each cell, or "No cells matched", then what the outage check found and where it looked.
