"use client";

import { FigureLink } from "@/components/ui/figure-link";
import { fillTemplate } from "@/lib/format";

import type { Segment } from "../schemas/reply-schema";

const FIGURE_FILL = "bg-figure-ref hover:bg-figure-ref-hover";

type ReplySegmentsProps = {
  segments: readonly Segment[];
  figureName: string;
  onFigure: (factId: string, trigger: HTMLElement) => void;
};

export function ReplySegments({
  segments,
  figureName,
  onFigure,
}: ReplySegmentsProps) {
  return segments.map((segment, index) => {
    if ("text" in segment) return segment.text;
    const { figure } = segment;
    if (figure.check === "held") return null;
    return (
      <FigureLink
        key={`${figure.fact_id}-${index}`}
        variant="reply"
        className={FIGURE_FILL}
        aria-haspopup="dialog"
        aria-label={fillTemplate(figureName, { figure: figure.text })}
        onClick={(event) => onFigure(figure.fact_id, event.currentTarget)}
      >
        {figure.text}
      </FigureLink>
    );
  });
}
// A run of reply text (F5 §6): plain text as given, each matched figure a FigureLink to its source rows, a held figure never shown.
