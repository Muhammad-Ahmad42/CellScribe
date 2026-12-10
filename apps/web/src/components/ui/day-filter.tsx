"use client";

import { useId, useRef } from "react";

import { DeferredTooltip } from "@/components/overlays/deferred-tooltip";

import {
  calendarGlyph,
  chevronLeftGlyph,
  chevronRightGlyph,
} from "@/components/ui/icons";
import { shiftDay } from "@/lib/format";

import { Button } from "./button";
import { IconButton } from "./icon-button";

export type DayFilterProps = {
  day: string | null;
  today: string;
  text: string;
  chooseLabel: string;
  groupLabel: string;
  previousLabel: string;
  nextLabel: string;
  nextReason?: string;
  allowFuture?: boolean;
  onChange: (day: string) => void;
};

function openPicker(input: HTMLInputElement | null) {
  if (!input) return;
  try {
    input.showPicker();
  } catch {
    input.focus();
  }
}

export function DayFilter(props: DayFilterProps) {
  const { day, today, text, groupLabel, nextReason, onChange } = props;
  const reasonId = useId();
  const picker = useRef<HTMLInputElement>(null);
  const shown = day ?? today;
  const atToday = !props.allowFuture && shown >= today;
  return (
    <div
      role="group"
      aria-label={groupLabel}
      className="flex items-center gap-mark-row"
    >
      <IconButton
        outline
        label={props.previousLabel}
        icon={chevronLeftGlyph}
        onClick={() => onChange(shiftDay(shown, -1))}
      />
      <span className="relative inline-flex">
        <Button
          icon={calendarGlyph}
          aria-label={props.chooseLabel}
          onClick={() => openPicker(picker.current)}
        >
          {text}
        </Button>
        <input
          ref={picker}
          type="date"
          tabIndex={-1}
          aria-hidden="true"
          max={props.allowFuture ? undefined : today}
          value={day ?? ""}
          className="pointer-events-none absolute inset-0 opacity-0"
          onChange={(event) =>
            event.target.value && onChange(event.target.value)
          }
        />
      </span>
      {atToday ? (
        <>
          <DeferredTooltip content={nextReason}>
            <IconButton
              outline
              label={props.nextLabel}
              icon={chevronRightGlyph}
              aria-disabled="true"
              aria-describedby={nextReason ? reasonId : undefined}
              onClick={(event) => event.preventDefault()}
            />
          </DeferredTooltip>
          {nextReason ? (
            <span id={reasonId} hidden>
              {nextReason}
            </span>
          ) : null}
        </>
      ) : (
        <IconButton
          outline
          label={props.nextLabel}
          icon={chevronRightGlyph}
          onClick={() => onChange(shiftDay(shown, 1))}
        />
      )}
    </div>
  );
}
// The Day control of E1 and G1 (Inputs board · Filters): previous day, the day button that opens the browser's date picker, next day.
