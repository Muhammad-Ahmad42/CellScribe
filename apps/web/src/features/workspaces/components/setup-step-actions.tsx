"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { useAllowed } from "@/lib/permissions";

import type { ChecklistWords } from "../lib/setup-checklist-words";
import { OPEN_WORDS } from "../lib/setup-step-table";
import { openingOf } from "../lib/setup-step-view";
import type { SetupStep } from "../schemas/setup-schema";
import { SetupLink } from "./setup-link";

export type SetupStepActionsProps = {
  step: SetupStep;
  titleId: string;
  workspaceId: string;
  words: ChecklistWords;
  busy: boolean;
  onSkip: (step: SetupStep, skipped: boolean) => void;
};

const GROW = "max-tablet:grow";

export function SetupStepActions(props: SetupStepActionsProps) {
  const { step, titleId, workspaceId, words, busy, onSkip } = props;
  const openId = useId();
  const skipId = useId();
  const canSkip = useAllowed(step.allowed_actions, "skip");
  const canUndo = useAllowed(step.allowed_actions, "unskip");
  const word = OPEN_WORDS[step.state];
  return (
    <div className="ms-auto flex flex-wrap gap-2 max-tablet:ms-0 max-tablet:basis-full laptop:max-desktop:basis-1/4 laptop:max-desktop:justify-end wide:min-w-approval-actions-wide wide:justify-end">
      <SetupLink
        {...openingOf(step, workspaceId, words)}
        id={openId}
        aria-labelledby={`${openId} ${titleId}`}
        kind={word === "open" ? "tertiary" : "secondary"}
        size="sm"
        className={GROW}
      >
        {words[word]}
      </SetupLink>
      {canSkip || canUndo ? (
        <Button
          id={skipId}
          aria-labelledby={`${skipId} ${titleId}`}
          kind="tertiary"
          size="sm"
          className={GROW}
          loading={busy}
          aria-disabled={busy || undefined}
          onClick={busy ? undefined : () => onSkip(step, canSkip)}
        >
          {canSkip ? words.skip : words.undoSkip}
        </Button>
      ) : null}
    </div>
  );
}
// A step's buttons (B5 §7): Start, Resume or Open, held back with its reason, then Skip or Undo skip when the API allows it.
