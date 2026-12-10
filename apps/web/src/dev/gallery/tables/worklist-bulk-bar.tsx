"use client";

import { BulkBar } from "@/components/overlays/bulk-bar";
import { inverseActionStyles } from "@/components/overlays/inverse-action";
import { Button } from "@/components/ui/button";

type WorklistBulkBarProps = {
  words: {
    label: string;
    count: string;
    assign: string;
    watch: string;
    report: string;
    clear: string;
  };
};

const none = () => undefined;

export function WorklistBulkBar({ words }: WorklistBulkBarProps) {
  const action = inverseActionStyles();
  return (
    <BulkBar
      label={words.label}
      count={words.count}
      clearLabel={words.clear}
      onClear={none}
      className="absolute start-1/2 bottom-(--doc-tables-bulk-bottom) -translate-x-1/2 rtl:translate-x-1/2"
    >
      {[words.assign, words.watch, words.report].map((word) => (
        <Button key={word} kind="tertiary" size="sm" className={action}>
          {word}
        </Button>
      ))}
    </BulkBar>
  );
}
// The Tables board's bulk bar, drawn in place at the foot of the worklist frame: the count, three actions and Clear the selection.
