"use client";

import { Tooltip } from "@/components/overlays/tooltip";
import { useCutText } from "@/components/overlays/use-cut-text";
import { displayName } from "@/lib/format";

type UploadFileNameProps = { name: string; size: string };

export function UploadFileName({ name, size }: UploadFileNameProps) {
  const { text, tip } = useCutText();
  return (
    <span className="flex min-w-0 items-baseline justify-between gap-2">
      <Tooltip content={displayName(name)} describes={false} {...tip}>
        <span ref={text} className="min-w-0 truncate font-medium">
          {displayName(name)}
        </span>
      </Tooltip>
      <span className="shrink-0 text-meta text-text-muted tabular-nums">
        {size}
      </span>
    </span>
  );
}
// A file's name cut short with the full name in a Tooltip on hover, and its size in MB (E3 §6, O11 §4); the row's action names it in full.
