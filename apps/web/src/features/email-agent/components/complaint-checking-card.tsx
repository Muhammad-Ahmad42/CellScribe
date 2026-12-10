"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { statusWaitingGlyph } from "@/components/ui/icons";
import { Timeline } from "@/components/ui/timeline";
import { TimelineStep } from "@/components/ui/timeline-step";

import { STEP_ORDER } from "../lib/complaint-codes";
import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";

type ComplaintCheckingCardProps = {
  complaint: Pick<Complaint, "state" | "step">;
  words: ComplaintWords;
};

type StepLook = "done" | "current" | "to_do" | "failed";

function lookOf(
  index: number,
  { state, step }: ComplaintCheckingCardProps["complaint"],
): StepLook {
  const at = step ? STEP_ORDER.indexOf(step) : -1;
  if (at < 0 || index > at) return "to_do";
  if (index < at) return "done";
  return state === "failed" ? "failed" : "current";
}

export function ComplaintCheckingCard({
  complaint,
  words,
}: ComplaintCheckingCardProps) {
  const headingId = useId();
  const { release } = words.reply;
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {words.view.checking.title}
        </h2>
        <Timeline>
          {STEP_ORDER.map((step, index) => {
            const look = lookOf(index, complaint);
            const stateLabel = release[look];
            return look === "to_do" ? (
              <TimelineStep
                key={step}
                state="waiting"
                icon={null}
                stateLabel={stateLabel}
              >
                <span className="text-text-muted">{words.steps[step]}</span>
              </TimelineStep>
            ) : (
              <TimelineStep
                key={step}
                state={look}
                icon={look === "current" ? statusWaitingGlyph : undefined}
                stateLabel={stateLabel}
              >
                <span className="font-medium">{words.steps[step]}</span>
              </TimelineStep>
            );
          })}
        </Timeline>
      </section>
    </Card>
  );
}
// "Checking this complaint" (F8 §8): the run's four real steps with their states, done, current, failed or not yet, and no spinner.
