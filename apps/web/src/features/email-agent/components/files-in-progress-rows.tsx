import Link from "next/link";

import {
  displayName,
  fillTemplate,
  formatClock,
  type ZoneClock,
} from "@/lib/format";

import { jobLink } from "../lib/job-target";
import type { JobsWords } from "../lib/jobs-words";
import type { JobsSummary } from "../schemas/job-schema";

type FilesRowsProps = {
  workspaceId: string;
  words: JobsWords;
  clock: ZoneClock;
  files: JobsSummary["files_in_progress"];
};

const ROW =
  "flex min-h-table-row-compact flex-col justify-center rounded-md px-2 py-1";

export function FilesInProgressRows({
  words,
  workspaceId,
  clock,
  files,
}: FilesRowsProps) {
  const { side } = words;
  if (files.length === 0) {
    return (
      <div className="flex flex-col gap-1">
        <span className="font-semibold">{side.emptyTitle}</span>
        <span className="text-meta text-text-muted">{side.emptyLine}</span>
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-1">
      {files.map((file) => {
        const link = jobLink(
          file.load_id ? { kind: "load", id: file.load_id } : null,
          workspaceId,
        );
        const time = formatClock(file.since, clock.zone);
        const line = fillTemplate(side.row, { step: file.step, time });
        const body = (
          <>
            <span className="font-medium">{displayName(file.name)}</span>
            <span className="text-meta text-text-muted tabular-nums">
              {line}
            </span>
          </>
        );
        return (
          <li key={`${file.name}:${file.since}`}>
            {link ? (
              <Link
                href={link.href}
                className={`${ROW} text-primary-text hover:bg-table-row-hover focus-visible:focus-ring`}
              >
                {body}
              </Link>
            ) : (
              <span className={ROW}>{body}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
// The rows of F4's side card (F4 §4): one per file with its step and since-time, a link to E4 when it has a load, or an empty line.
