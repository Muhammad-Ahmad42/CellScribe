"use client";

import Link from "next/link";

import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan } from "@/lib/session";

import type { ProgressWords } from "../lib/progress-words";
import type { Run } from "../schemas/run-schema";

type RunFilesProps = {
  workspaceId: string;
  files: Run["files"];
  words: ProgressWords;
};

export function RunFiles({ workspaceId, files, words }: RunFilesProps) {
  const mayRead = useCan("loads.read");
  if (files.length === 0) return null;
  return (
    <div className="flex flex-col gap-1 border-t border-border py-rule-row text-secondary">
      <span>{words.side.files}</span>
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {files.map((file) => {
          const loadId = file.load_id;
          const href = hrefFor("analyses.dataHealth", { workspaceId, loadId });
          const score = file.health_score;
          return (
            <li key={loadId} className="flex flex-wrap gap-x-2">
              {mayRead ? (
                <Link
                  href={href}
                  className="rounded-sm text-primary-text focus-visible:focus-ring"
                >
                  {file.file_name}
                </Link>
              ) : (
                <span>{file.file_name}</span>
              )}
              {score === null ? null : (
                <span className="text-text-muted tabular-nums">
                  {fillTemplate(words.side.fileHealth, { score })}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
// The files of a run as links to their data health (E5 §4), each with its score in Mist; plain names for who may not open E4.
