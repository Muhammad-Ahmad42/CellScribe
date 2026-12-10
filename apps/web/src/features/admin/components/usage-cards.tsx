import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { fillTemplate, formatCount } from "@/lib/format";

import { dash } from "../lib/plans-view";
import type { PlansWords } from "../lib/plans-words";
import type { UsageReport } from "../schemas/usage-schema";

type UsageCardsProps = { usage: UsageReport; words: PlansWords["usage"] };

const figure = (value: number | null) =>
  value === null ? dash : formatCount(value);

export function UsageCards({ usage, words }: UsageCardsProps) {
  const { totals } = usage;
  return (
    <ul
      aria-label={words.caption}
      className="flex flex-col gap-2 tablet:hidden"
    >
      {usage.data.map((row) => (
        <li
          key={row.workspace_id}
          className="flex flex-col gap-1 rounded-md border border-border px-3 py-3"
        >
          <span className="font-medium">{row.workspace_name}</span>
          <span className="text-secondary text-text-muted tabular-nums">
            {fillTemplate(words.line, {
              cells: figure(row.active_cells),
              reports: figure(row.reports),
              tokens: figure(row.model_tokens),
            })}
          </span>
          {row.missing_reason ? (
            <VisuallyHidden>{row.missing_reason.text}</VisuallyHidden>
          ) : null}
        </li>
      ))}
      <li className="flex flex-col gap-1 rounded-md border border-border px-3 py-3 font-semibold">
        <span>{words.total}</span>
        <span className="text-secondary tabular-nums">
          {fillTemplate(words.line, {
            cells: figure(totals.active_cells),
            reports: figure(totals.reports),
            tokens: figure(totals.model_tokens),
          })}
        </span>
      </li>
    </ul>
  );
}
// J18's usage on a phone (J18 §10): one card per workspace with "cells · reports · tokens", and a card for the total.
