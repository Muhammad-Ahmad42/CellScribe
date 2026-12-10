"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";

import { STEP_ICONS } from "../lib/setup-step-table";
import { stepLabel } from "../lib/setup-step-view";
import {
  SetupStepActions,
  type SetupStepActionsProps,
} from "./setup-step-actions";
import { SetupStepState } from "./setup-step-state";

export type SetupStepCardProps = Omit<SetupStepActionsProps, "titleId"> & {
  index: number;
  zone: string;
};

export function SetupStepCard(props: SetupStepCardProps) {
  const { step, index, zone, words } = props;
  const titleId = useId();
  const { title, line } = words.steps[step.key];
  return (
    <Card
      asChild
      padding="compact"
      className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
    >
      <article aria-labelledby={titleId}>
        <IconTile icon={STEP_ICONS[step.key]} />
        <div className="flex min-w-0 grow basis-approval-text flex-col gap-1 max-tablet:basis-0">
          <span className="text-label tracking-label text-text-muted">
            {stepLabel(step, index, words)}
          </span>
          <h2 id={titleId} className="text-card-heading">
            {title}
          </h2>
          <p className="text-secondary text-text-muted">{line}</p>
        </div>
        <SetupStepState step={step} zone={zone} words={words} />
        <SetupStepActions {...props} titleId={titleId} />
      </article>
    </Card>
  );
}
// One step of the checklist (B5 §4): its tile, its label, title and description, its state, and its actions at the end.
