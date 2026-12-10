"use client";

import type { VisitsFormWords } from "../lib/visits-form-words";
import type { VisitsWords } from "../lib/visits-words";
import type { ChangeOption, TestPointList } from "../schemas/visits-schema";
import type { Resource } from "@/lib/store";
import { VisitsChangeCard } from "./visits-change-card";
import { VisitsRulesCard } from "./visits-rules-card";

type VisitsAsideProps = {
  workspaceId: string;
  words: VisitsWords;
  formWords: VisitsFormWords;
  change: ChangeOption | null;
  points: Resource<TestPointList>;
  hasCells: boolean;
  onRetry: () => void;
};

export function VisitsAside(props: VisitsAsideProps) {
  const { workspaceId, words, formWords, change } = props;
  return (
    <aside
      aria-label={words.side.label}
      className="flex min-w-0 flex-col gap-4"
    >
      {change ? (
        <VisitsChangeCard
          change={change}
          points={props.points}
          hasCells={props.hasCells}
          workspaceId={workspaceId}
          words={formWords}
          onRetry={props.onRetry}
        />
      ) : null}
      <VisitsRulesCard words={words} />
    </aside>
  );
}
// The side column (K13 §4): the change card when the address names a change, then "How field visits work".
