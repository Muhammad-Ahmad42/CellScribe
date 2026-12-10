import type { ReactNode } from "react";

import { displayName, fillTemplate } from "@/lib/format";

import type { FileView } from "../lib/load-health-file-view";
import type { LoadHealthWords } from "../lib/load-health-words";
import { LoadHealthFileState } from "./load-health-file-state";

type LoadHealthFileCardProps = {
  file: FileView;
  words: LoadHealthWords["files"];
  dash: string;
  action: ReactNode;
};

export function LoadHealthFileCard(props: LoadHealthFileCardProps) {
  const { file, words, dash, action } = props;
  const head = fillTemplate(words.cardVia, {
    via: file.via ?? dash,
    time: file.time ?? dash,
  });
  const facts = fillTemplate(words.card, {
    rows: file.rows,
    rejected: file.rejected ?? dash,
    health: file.health ?? dash,
  });
  return (
    <div className="flex flex-col gap-2 rounded-md border border-border p-3">
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 font-medium wrap-anywhere">
          {displayName(file.name)}
        </span>
        <LoadHealthFileState file={file} />
      </div>
      <span className="text-meta text-text-muted tabular-nums">{head}</span>
      <span className="text-secondary tabular-nums">{facts}</span>
      {action}
    </div>
  );
}
// A file as a card on a phone (E4 §10): the name with its pill, the source and time, the rows and score, and "Replace" at full width.
