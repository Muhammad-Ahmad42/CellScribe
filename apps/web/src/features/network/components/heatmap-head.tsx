"use client";

import type { Ref } from "react";

import { Button } from "@/components/ui/button";
import { fillTemplate } from "@/lib/format";

import type { NetworkHealthWords } from "../lib/network-health-words";

type HeatmapHeadProps = {
  titleId: string;
  titleRef: Ref<HTMLHeadingElement>;
  group: string | null;
  words: NetworkHealthWords;
  onShowAll: () => void;
};

export function HeatmapHead(props: HeatmapHeadProps) {
  const { titleId, titleRef, group, words, onShowAll } = props;
  const { heatmap } = words;
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="flex min-w-0 flex-col gap-1">
        <h2
          id={titleId}
          ref={titleRef}
          tabIndex={-1}
          className="text-card-heading outline-none"
        >
          {group
            ? fillTemplate(heatmap.cellsTitle, { group })
            : heatmap.groupsTitle}
        </h2>
        <p className="text-meta text-text-muted">
          {group ? heatmap.cellsLine : heatmap.groupsLine}
        </p>
      </div>
      {group ? (
        <Button kind="tertiary" size="sm" className="-me-2" onClick={onShowAll}>
          {heatmap.showAll}
        </Button>
      ) : null}
    </div>
  );
}
// The heatmap card's head (D6 §4): "Groups by day" or "{group}: cells by day" over its line, and "Show all groups" with a group.
