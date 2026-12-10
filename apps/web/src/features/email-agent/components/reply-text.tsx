"use client";

import { textGroups } from "../lib/text-groups";
import type { TextBlock } from "../schemas/reply-schema";
import { ReplyList } from "./reply-list";
import { ReplySegments } from "./reply-segments";

type ReplyTextProps = {
  blocks: readonly TextBlock[];
  figureName: string;
  onFigure: (factId: string, trigger: HTMLElement) => void;
};

export function ReplyText({ blocks, figureName, onFigure }: ReplyTextProps) {
  const run = { figureName, onFigure };
  return (
    <div className="flex flex-col gap-3 text-prose wide:max-w-running-text">
      {textGroups(blocks).map(({ paragraph, list }, index) => (
        <div key={index} className="flex flex-col gap-stack-tight">
          {paragraph ? (
            <p className="whitespace-pre-line">
              <ReplySegments segments={paragraph.segments} {...run} />
            </p>
          ) : null}
          {list ? <ReplyList items={list.items} {...run} /> : null}
        </div>
      ))}
    </div>
  );
}
// The reply's text (F5 §4.1): every block in its order, groups 12 apart, a lead line with its list 6 apart, each figure a link.
