"use client";

import { triangleAlertGlyph } from "@/components/ui/icons";

import { useSetupSteps } from "../hooks/use-setup-steps";
import type {
  ChecklistWords,
  SetupToastWords,
} from "../lib/setup-checklist-words";
import type { Setup, SetupStep } from "../schemas/setup-schema";
import { PageBanner } from "./page-banner";
import { SetupStepCard } from "./setup-step-card";

type SetupStepListProps = {
  setup: Setup;
  workspaceId: string;
  zone: string;
  words: ChecklistWords;
  toasts: SetupToastWords;
};

const WARNING = { tone: "warning", icon: triangleAlertGlyph } as const;

const couldNotCheck = ({ steps, partial }: Setup) =>
  steps.some(({ key }) => partial.includes(key));

export function SetupStepList(props: SetupStepListProps) {
  const { setup, workspaceId, zone, words, toasts } = props;
  const { pending, conflict, setSkipped } = useSetupSteps(workspaceId, toasts);
  const onSkip = ({ key }: SetupStep, skipped: boolean) =>
    setSkipped({ key, step: words.steps[key].title, skipped });
  return (
    <>
      {conflict ? (
        <PageBanner {...WARNING} role="status">
          {words.conflict}
        </PageBanner>
      ) : null}
      {couldNotCheck(setup) ? (
        <PageBanner {...WARNING} lead={words.partialLead}>
          {words.partial}
        </PageBanner>
      ) : null}
      <ol aria-label={words.list} className="flex flex-col gap-3">
        {setup.steps.map((step, index) => (
          <li key={step.key}>
            <SetupStepCard
              {...{ step, index, zone, words, workspaceId, onSkip }}
              busy={pending.includes(step.key)}
            />
          </li>
        ))}
      </ol>
    </>
  );
}
// The steps in order (B5 §4, §8): what changed elsewhere and what could not be checked above them, then a card for each.
