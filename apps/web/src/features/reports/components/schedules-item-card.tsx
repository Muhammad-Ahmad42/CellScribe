"use client";

import { type ReactNode, useId } from "react";

import { Card } from "@/components/ui/card";
import { IconTile } from "@/components/ui/icon-tile";
import {
  circleCheckGlyph,
  circlePauseGlyph,
  type Glyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";
import { TextButton } from "@/components/ui/text-button";

type SchedulesItemCardProps = {
  icon: Glyph;
  label: string;
  paused: boolean;
  stateWords: { active: string; paused: string };
  title: string;
  meta: string;
  next: ReactNode;
  actions: ReactNode;
  onOpen: () => void;
};

export function SchedulesItemCard(props: SchedulesItemCardProps) {
  const { icon, label, paused, stateWords, title, meta } = props;
  const titleId = useId();
  return (
    <li>
      <Card asChild padding="compact">
        <article
          aria-labelledby={titleId}
          className="flex flex-wrap items-center gap-x-approval-item-column gap-y-approval-item-row"
        >
          <IconTile icon={icon} />
          <div className="flex min-w-0 grow basis-kpi-grid flex-col gap-1 max-tablet:basis-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-label tracking-label text-text-muted">
                {label}
              </span>
              <Pill
                size="sm"
                tone={paused ? "neutral" : "success"}
                icon={paused ? circlePauseGlyph : circleCheckGlyph}
              >
                {paused ? stateWords.paused : stateWords.active}
              </Pill>
            </div>
            <TextButton
              tone="title"
              id={titleId}
              onClick={props.onOpen}
              className="self-start wrap-anywhere hover:underline"
            >
              {title}
            </TextButton>
            <span className="text-secondary text-text-muted tabular-nums">
              {meta}
            </span>
          </div>
          <div className="flex min-w-0 flex-col gap-1 text-secondary tabular-nums max-tablet:basis-full tablet:w-figure-grid">
            {props.next}
          </div>
          <div className="ms-auto flex flex-wrap justify-end gap-2 max-tablet:ms-0 max-tablet:basis-full max-tablet:flex-col tablet:w-figure-grid">
            {props.actions}
          </div>
        </article>
      </Card>
    </li>
  );
}
// One schedule or alert rule as E7's item card (J12 §4): the tile, label and state, the name that opens it, its line, "Next" and actions.
