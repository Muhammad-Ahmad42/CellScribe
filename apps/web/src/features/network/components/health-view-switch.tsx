"use client";

import { useId } from "react";

import { SegmentedControl } from "@/components/ui/segmented-control";

import type { HealthView } from "../hooks/use-network-health-query";
import type { NetworkHealthWords } from "../lib/network-health-words";

type HealthViewSwitchProps = {
  value: HealthView;
  words: NetworkHealthWords;
  onChange: (view: string) => void;
};

const VIEWS = ["heatmap", "table", "map"] as const;

export function HealthViewSwitch({
  value,
  words,
  onChange,
}: HealthViewSwitchProps) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-field max-tablet:w-full">
      <span id={labelId} className="text-label tracking-label text-text">
        {words.viewLabel}
      </span>
      <SegmentedControl
        aria-labelledby={labelId}
        value={value}
        options={VIEWS.map((view) => ({
          value: view,
          label: words.views[view],
        }))}
        onChange={onChange}
      />
    </div>
  );
}
// D6's "View" switch (D6 §4): Heatmap, Table and Map in a segmented control under its label; it changes the view, not a filter.
