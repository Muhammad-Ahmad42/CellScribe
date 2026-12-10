"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { Timeline } from "@/components/ui/timeline";

import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";
import { ReleaseStep } from "./release-step";

type ReleaseTimelineCardProps = {
  reply: Reply;
  words: ReplyWords;
  zone: string;
  now: number;
};

export function ReleaseTimelineCard({
  reply,
  words,
  zone,
  now,
}: ReleaseTimelineCardProps) {
  const headingId = useId();
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {words.release.title}
        </h2>
        <Timeline>
          {reply.steps.map((step, index) => (
            <ReleaseStep
              key={`${step.kind}-${index}`}
              step={step}
              reply={reply}
              words={words}
              zone={zone}
              now={now}
            />
          ))}
        </Timeline>
      </section>
    </Card>
  );
}
// F5's release timeline (F5 §4.1): the steps the API built, in their order.
