import Link from "next/link";

import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import type { ReportListWords } from "../lib/report-list-words";
import type { RowView } from "../lib/report-list-view";
import { ReportStateCell } from "./report-state-cell";

type ReportCardProps = { row: RowView; words: ReportListWords };

function healthLine(row: RowView, words: ReportListWords): string {
  const { health } = row;
  if (health.text !== null) {
    return fillTemplate(words.card.health, { score: health.text });
  }
  const reason = health.reason.charAt(0).toLowerCase() + health.reason.slice(1);
  return fillTemplate(words.card.healthNone, { reason });
}

const SEPARATOR = " · ";
const joined = (text: string) => SEPARATOR + text;
const lineOf = (row: RowView) =>
  [row.sub, row.period, row.scope.text].join(SEPARATOR);

export function ReportCard({ row, words }: ReportCardProps) {
  const { partial } = row;
  return (
    <Card
      tone="flat"
      nested
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <span className="flex items-center justify-between gap-2">
        <Link
          href={row.href}
          data-report-title
          className="rounded-sm font-semibold text-primary-text focus-visible:focus-ring"
        >
          {row.title}
        </Link>
        <ReportStateCell row={row} withLine={false} />
      </span>
      <span className="text-meta text-text-muted">{lineOf(row)}</span>
      <span className="text-secondary tabular-nums">
        {healthLine(row, words)}
        {partial ? joined(partial.text) : ""}
      </span>
      {row.changed ? (
        <span className="text-meta text-warning">{row.changed}</span>
      ) : null}
    </Card>
  );
}
// One report on a phone (G1 §10; the Tables board): the title link and pill, kind, period and scope, data health, and the marks.
