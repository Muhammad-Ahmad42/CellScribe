"use client";

import { Card } from "@/components/ui/card";
import { fillTemplate, zoneOffset } from "@/lib/format";
import { useZoneClock } from "@/lib/reads";

import type { StartWords } from "../lib/start-words";

type AnalysisStepsCardProps = {
  workspaceId: string;
  words: StartWords["side"];
};

export function AnalysisStepsCard({
  workspaceId,
  words,
}: AnalysisStepsCardProps) {
  const { zone, now } = useZoneClock(workspaceId);
  return (
    <Card
      asChild
      padding="side"
      className="flex min-w-0 grow basis-split-side flex-col gap-card-tight wide:max-w-list-side-wide"
    >
      <aside aria-labelledby="analysis-steps-title">
        <h2 id="analysis-steps-title" className="text-card-heading">
          {words.title}
        </h2>
        <ol className="m-0 flex list-decimal flex-col gap-1 ps-list-indent text-secondary text-text-muted">
          {words.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="text-meta text-text-muted">
          {fillTemplate(words.zone, { zone, offset: zoneOffset(zone, now) })}
        </p>
      </aside>
    </Card>
  );
}
// E2's side card (E2 §4): what the analysis does in E5's eight steps, and the zone its days and times follow.
