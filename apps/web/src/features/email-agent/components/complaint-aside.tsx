"use client";

import type { ComplaintWords } from "../lib/complaints-words";
import type { Complaint } from "../schemas/complaint-schema";
import { ComplaintReleaseCard } from "./complaint-release-card";
import { PlaceAndTimeCard } from "./place-and-time-card";
import { ServingCellsCard } from "./serving-cells-card";

type ComplaintAsideProps = {
  complaint: Complaint;
  words: ComplaintWords;
  zone: string;
  now: number;
};

export function ComplaintAside(props: ComplaintAsideProps) {
  const { complaint, words } = props;
  return (
    <aside className="flex min-w-0 grow basis-review-side flex-col gap-4">
      <PlaceAndTimeCard complaint={complaint} words={words} />
      <ServingCellsCard complaint={complaint} words={words} />
      <ComplaintReleaseCard {...props} />
    </aside>
  );
}
// F8's aside (F8 §4.2): the place and time, the serving cells and the release timeline, in cards 16 apart.
