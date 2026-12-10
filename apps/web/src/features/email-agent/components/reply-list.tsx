"use client";

import type { Segment } from "../schemas/reply-schema";
import { ReplySegments } from "./reply-segments";

type ReplyListProps = {
  items: readonly (readonly Segment[])[];
  figureName: string;
  onFigure: (factId: string, trigger: HTMLElement) => void;
};

export function ReplyList({ items, figureName, onFigure }: ReplyListProps) {
  return (
    <ul className="flex list-disc flex-col gap-1 ps-list-indent">
      {items.map((item, index) => (
        <li key={index}>
          <ReplySegments
            segments={item}
            figureName={figureName}
            onFigure={onFigure}
          />
        </li>
      ))}
    </ul>
  );
}
// One bulleted list of the reply's text (F5 §4.1): items 4 apart, indented 20, each figure a link to its sources.
