"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { Timeline } from "@/components/ui/timeline";

import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";
import { ComplaintReleaseStep } from "./complaint-release-step";

type ComplaintReleaseCardProps = {
  complaint: Complaint;
  words: ComplaintWords;
  zone: string;
  now: number;
};

export function ComplaintReleaseCard(props: ComplaintReleaseCardProps) {
  const { complaint, words, zone, now } = props;
  const headingId = useId();
  return (
    <Card asChild padding="side" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {words.view.release.title}
        </h2>
        <Timeline>
          {complaint.steps.map((step, index) => (
            <ComplaintReleaseStep
              key={`${step.kind}-${index}`}
              {...{ step, words, zone, now }}
            />
          ))}
        </Timeline>
      </section>
    </Card>
  );
}
// F8's release timeline (F8 §4.2): the steps the API built, in their order, drafted to sent.
