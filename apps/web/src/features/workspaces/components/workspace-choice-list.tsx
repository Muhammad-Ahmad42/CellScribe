"use client";

import { Skeleton } from "@/components/ui/skeleton";

import type { ChooseWords } from "../lib/setup-words";
import type { WorkspaceChoice } from "../lib/workspace-choices";
import { WorkspaceChoiceRow } from "./workspace-choice-row";

type WorkspaceChoiceListProps = {
  words: ChooseWords;
  choices: readonly WorkspaceChoice[] | null;
  onOpen: (choice: WorkspaceChoice) => void;
};

const LIST = "m-0 flex list-none flex-col gap-2 p-0";

export function WorkspaceChoiceList({
  words,
  choices,
  onOpen,
}: WorkspaceChoiceListProps) {
  if (!choices) {
    return (
      <ul aria-busy="true" aria-label={words.loading} className={LIST}>
        {[0, 1, 2].map((row) => (
          <li key={row}>
            <Skeleton className="h-control-touch w-full rounded-md" />
          </li>
        ))}
      </ul>
    );
  }
  return (
    <ul aria-label={words.list} className={LIST}>
      {choices.map((choice) => (
        <li key={choice.id}>
          <WorkspaceChoiceRow choice={choice} words={words} onOpen={onOpen} />
        </li>
      ))}
    </ul>
  );
}
// B4's list (B4 §4, §8): one link row per membership in the order returned, or three skeleton rows while /v1/me loads.
