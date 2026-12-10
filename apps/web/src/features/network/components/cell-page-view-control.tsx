"use client";

import { useId } from "react";

import { segmentedStyles } from "@/components/ui/segmented-control";

import type { CellView } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";

type CellPageViewControlProps = {
  value: CellView;
  hourly: boolean;
  words: CellPageWords["kpi"];
  onChange: (view: CellView) => void;
};

export function CellPageViewControl(props: CellPageViewControlProps) {
  const { value, hourly, words, onChange } = props;
  const reasonId = useId();
  const options: { value: CellView; label: string }[] = [
    { value: "day", label: words.byDay },
    { value: "hour", label: words.byHour },
    { value: "table", label: words.table },
  ];
  return (
    <div className="flex flex-col gap-1">
      <div
        role="group"
        aria-label={words.view}
        className={segmentedStyles().track()}
      >
        {options.map((option) => {
          const asleep = option.value === "hour" && !hourly;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={option.value === value}
              aria-disabled={asleep || undefined}
              aria-describedby={asleep ? reasonId : undefined}
              className={segmentedStyles({
                chosen: option.value === value,
              }).item({ className: "aria-disabled:text-text-disabled" })}
              onClick={() => (asleep ? undefined : onChange(option.value))}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      {hourly ? null : (
        <span id={reasonId} className="text-meta text-text-muted">
          {words.needsHourly}
        </span>
      )}
    </div>
  );
}
// D5's View control (D5 §7): By day, By hour and Table; By hour stays focusable but asleep on daily data, described by its reason.
