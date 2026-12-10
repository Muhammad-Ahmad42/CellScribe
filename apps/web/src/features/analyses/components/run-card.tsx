import Link from "next/link";

import { Card } from "@/components/ui/card";
import { fillTemplate, pluralTemplate } from "@/lib/format";

import type { RowView } from "../lib/run-list-view";
import type { RunsWords } from "../lib/runs-words";
import { FilesFigure } from "./files-figure";
import { RunStatePill } from "./run-state-pill";

type RunCardProps = { row: RowView; words: RunsWords };

const FILES_MARK = "\u0000";

function reasonOr(reason: string, none: string): string {
  return reason ? reason.charAt(0).toLowerCase() + reason.slice(1) : none;
}

function figuresLine(row: RowView, words: RunsWords): string {
  const { card } = words;
  const none = card.noHealth;
  const { counts } = row.issues;
  return fillTemplate(card.figures, {
    files: FILES_MARK,
    health: row.health.text ?? reasonOr(row.health.reason, none),
    issues: counts
      ? pluralTemplate(card.issues, counts.all)
      : reasonOr(row.issues.reason, none),
  });
}

export function RunCard({ row, words }: RunCardProps) {
  const { state } = row;
  const line = fillTemplate(words.card.trigger, {
    trigger: row.trigger,
    time: row.time,
  });
  return (
    <Card
      tone="flat"
      nested
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <span className="flex items-center justify-between gap-2">
        <Link
          href={row.href}
          className="rounded-sm font-semibold text-primary-text focus-visible:focus-ring"
        >
          {row.label}
        </Link>
        <RunStatePill look={state} word={state.word} tip={state.tip} />
      </span>
      <span className="text-meta text-text-muted">{row.scope}</span>
      <span className="text-secondary tabular-nums">{line}</span>
      <span className="flex flex-wrap items-center text-secondary tabular-nums">
        {figuresLine(row, words)
          .split(FILES_MARK)
          .flatMap((part, index) => [
            index > 0 ? <FilesFigure key="files" files={row.files} /> : null,
            part,
          ])}
      </span>
    </Card>
  );
}
// One run on a phone (E1 §10; the Tables board): the label link and state pill, the scope, how it started, files, health and issues.
