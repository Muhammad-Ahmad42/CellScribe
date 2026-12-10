"use client";

import { type ReactNode, useId } from "react";

import { Card } from "@/components/ui/card";
import { RuleRow } from "@/components/ui/rule-row";
import { fillTemplate, formatNumber, zoneOffset } from "@/lib/format";

import type { RunWords } from "../lib/run-words";
import { timedLine } from "../lib/timed-line";
import type { AgentRun } from "../schemas/agent-run-schema";
import { TimedText } from "./timed-text";

type RunSummaryCardProps = {
  run: AgentRun;
  words: RunWords;
  analysis: string | null;
  zone: string;
  now: number;
};

const of = (words: RunWords["summary"], use: { used: number; limit: number }) =>
  fillTemplate(words.of, {
    used: formatNumber(use.used),
    limit: formatNumber(use.limit),
  });

export function RunSummaryCard(props: RunSummaryCardProps) {
  const { run, words, analysis, zone, now } = props;
  const headingId = useId();
  const s = words.summary;
  const timed = { zone, name: words.header.timeName };
  const time = (at: string | null, template = "{time}") =>
    at ? <TimedText line={timedLine(template, at)} {...timed} /> : s.dash;
  const rows: [string, ReactNode][] = [
    [s.level, s.levels[run.autonomy]],
    [s.attempt, run.attempt],
    [s.started, time(run.started_at)],
    [s.finished, time(run.finished_at)],
    [s.calls, of(s, run.budgets.tool_calls)],
    [s.tokensIn, of(s, run.budgets.tokens_in)],
    [s.tokensOut, of(s, run.budgets.tokens_out)],
    [s.versions, fillTemplate(s.versionLine, { ...run.versions })],
    [s.analysis, analysis ?? s.dash],
  ];
  return (
    <Card asChild padding="side" className="flex flex-col gap-card-tight">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {s.title}
        </h2>
        <dl className="m-0 tabular-nums">
          {rows.map(([label, value]) => (
            <RuleRow described key={label} item={label} approver={value} />
          ))}
        </dl>
        <span className="text-meta text-text-muted">
          {fillTemplate(s.zone, { zone, offset: zoneOffset(zone, now) })}
        </span>
      </section>
    </Card>
  );
}
// F3's "This run" card (F3 §4.1, §8): the level, the attempt, the times, the budgets used, the versions and the analysis it read.
