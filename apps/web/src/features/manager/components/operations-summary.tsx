"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";

import { statSpecs } from "../lib/operations-cards";
import type { OperationsWords } from "../lib/operations-words";
import type { Operations } from "../schemas/operations-schema";
import { OperationsPart } from "./operations-part";
import { OperationsStatCard } from "./operations-stat-card";

type SummaryProps = {
  view: Operations;
  words: OperationsWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function OperationsSummary(props: SummaryProps) {
  const { view, words, access, onRetry } = props;
  return (
    <ul className="grid grid-fit-kpi-grid gap-4">
      {statSpecs(view, words).map(({ key, part, ...spec }) => (
        <li key={key} className="flex *:grow">
          <OperationsPart
            {...{ part, access, onRetry }}
            title={words.loadFailed}
          >
            <OperationsStatCard {...spec} />
          </OperationsPart>
        </li>
      ))}
    </ul>
  );
}
// H3's four stat cards (H3 §4, §8): emails handled, sent on their own, reports on time and data health, each failing alone.
