"use client";

import { Icon } from "@/components/ui/icon";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate, formatCount } from "@/lib/format";

import { useRun } from "../hooks/use-run";
import type { AnalysesWords } from "../lib/analyses-words";
import {
  episodeLine,
  figureLine,
  issueParts,
  noteParts,
} from "../lib/stats-view";
import { RunStatsSkeleton } from "./run-stats-skeleton";
import { StatCard } from "@/components/ui/stat-card";

export type RunStatCardsProps = {
  workspaceId: string;
  runId: string;
  words: Pick<AnalysesWords, "stats" | "load">;
};

const TONES = {
  critical: "font-medium whitespace-nowrap text-critical",
  warning: "font-medium whitespace-nowrap text-warning",
  muted: "whitespace-nowrap text-text-muted",
  plain: "whitespace-nowrap",
} as const;
const LINE = "text-secondary tabular-nums";

export function RunStatCards({ workspaceId, runId, words }: RunStatCardsProps) {
  const { resource } = useRun(workspaceId, runId);
  const summary = resource.data?.summary;
  const { stats, load } = words;
  if (!summary) return <RunStatsSkeleton label={stats.label} />;
  const { notes, figures } = summary;
  const held = figures.value === null ? null : figureLine(figures.value, stats);
  return (
    <ul aria-label={stats.label} className="grid grid-fit-kpi-grid gap-4">
      <StatCard label={stats.issues} figure={formatCount(summary.issues.all)}>
        <span className={LINE}>
          {issueParts(summary, stats, load).map((part, index) => (
            <span key={part.text}>
              {index > 0 ? load.separator : null}
              <span className={TONES[part.tone]}>{part.text}</span>
            </span>
          ))}
        </span>
      </StatCard>
      <StatCard
        label={stats.episodes}
        figure={formatCount(summary.episodes.count)}
      >
        <span className={`${LINE} text-text-muted`}>
          {episodeLine(summary, stats)}
        </span>
      </StatCard>
      {notes.value === null ? (
        <StatCard label={stats.notes} figure={load.dash} tint>
          <span className={`${LINE} text-text-muted`}>
            {stats.notesUnavailable}
          </span>
        </StatCard>
      ) : (
        <StatCard
          label={stats.notes}
          figure={formatCount(notes.value.waiting)}
          tint
        >
          <span className={LINE}>
            {noteParts(notes.value, stats).join(load.separator)}
          </span>
        </StatCard>
      )}
      <StatCard
        label={stats.figures}
        figure={
          figures.value === null ? (
            load.dash
          ) : (
            <>
              {`${formatCount(figures.value.matched)} `}
              <span className="text-figure-unit text-text-muted">
                {fillTemplate(stats.of, { total: figures.value.total })}
              </span>
            </>
          )
        }
      >
        <span
          className={`inline-flex items-center gap-stack-tight text-secondary ${held?.held ? TONES.warning : "text-text-muted"}`}
        >
          {held?.held ? <Icon glyph={triangleAlertGlyph} /> : null}
          {held?.text ?? stats.figuresUnavailable}
        </span>
      </StatCard>
    </ul>
  );
}
// E6's four stat cards (E6 §4.1, §8): issues, episodes, notes waiting (tinted) and number checks, a list named "Summary".
