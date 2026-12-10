import { Card } from "@/components/ui/card";
import { Timeline } from "@/components/ui/timeline";
import type { ZoneClock } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { ProgressWords } from "../lib/progress-words";
import { stepView } from "../lib/step-view";
import type { Run } from "../schemas/run-schema";
import { PausedLine } from "./paused-line";
import { RunStep } from "./run-step";

type RunStepsProps = {
  workspaceId: string;
  run: Run;
  clock: ZoneClock;
  words: ProgressWords;
  onRetry: (key: string) => void;
  onRefresh: () => void;
};

export function RunSteps(props: RunStepsProps) {
  const { workspaceId, run, clock, words, onRetry, onRefresh } = props;
  const mayRead = useCan("loads.read");
  const loadId = run.load_id;
  const healthHref =
    mayRead && loadId
      ? hrefFor("analyses.dataHealth", { workspaceId, loadId })
      : null;
  return (
    <Card
      asChild
      padding="screen"
      className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3"
    >
      <section aria-labelledby="run-steps-title">
        <h2 id="run-steps-title" className="text-card-heading">
          {words.stepsTitle}
        </h2>
        <PausedLine zone={clock.zone} words={words} onRefresh={onRefresh} />
        <Timeline aria-label={words.stepsLabel}>
          {run.steps.map((step) => (
            <RunStep
              key={step.key}
              {...{ workspaceId, run, words, healthHref, onRetry }}
              step={stepView(step, clock, words)}
            />
          ))}
        </Timeline>
      </section>
    </Card>
  );
}
// E5's Steps card (E5 §4): the title, the paused line while updates are down, and the Timeline of the eight steps.
