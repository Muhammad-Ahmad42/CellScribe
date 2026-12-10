"use client";

import { type Ref, useId } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Timeline } from "@/components/ui/timeline";

import type { StepView } from "../lib/run-steps";
import type { RunWords } from "../lib/run-words";
import { timedLine } from "../lib/timed-line";
import { AgentStep } from "./agent-step";
import { TimedText } from "./timed-text";

type RunStepsCardProps = {
  steps: readonly StepView[];
  words: RunWords;
  zone: string;
  pausedAt: number | null;
  onRefresh: () => void;
  focusRef: Ref<HTMLHeadingElement>;
};

export function RunStepsCard(props: RunStepsCardProps) {
  const { steps, words, zone, pausedAt, onRefresh, focusRef } = props;
  const headingId = useId();
  const timeName = words.header.timeName;
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2
          id={headingId}
          ref={focusRef}
          tabIndex={-1}
          className="text-card-heading outline-none"
        >
          {words.steps.title}
        </h2>
        {pausedAt === null ? null : (
          <div className="flex flex-wrap items-center gap-x-2 text-meta text-text-muted">
            <span>
              <TimedText
                line={timedLine(
                  words.steps.paused,
                  new Date(pausedAt).toISOString(),
                )}
                zone={zone}
                name={timeName}
              />{" "}
              {words.steps.pausedLine}
            </span>
            <Button kind="secondary" size="sm" onClick={onRefresh}>
              {words.steps.refresh}
            </Button>
          </div>
        )}
        <Timeline aria-labelledby={headingId}>
          {steps.map((step) => (
            <AgentStep key={step.key} {...{ step, zone, timeName }} />
          ))}
        </Timeline>
      </section>
    </Card>
  );
}
// F3's Steps card (F3 §4.1, §8): the Timeline of real steps, with the paused-updates notice and its Refresh while the stream is down.
