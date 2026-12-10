import { TableCell } from "@/components/ui/table-cell";
import { TableRow } from "@/components/ui/table-row";

import type { JobsWords } from "../lib/jobs-words";
import type { JobRowView } from "../lib/jobs-view";
import { JobLabel } from "./job-label";
import { JobRetryButton } from "./job-retry-button";
import { JobStatePill } from "./job-state-pill";
import { JobStep } from "./job-step";
import { JobWhen } from "./job-when";

type JobRowProps = {
  row: JobRowView;
  words: JobsWords;
  pending: boolean;
  onRetry: () => void;
};

const SUB = "text-meta whitespace-nowrap text-text-muted";

export function JobRow({ row, words, pending, onRetry }: JobRowProps) {
  const sub = row.failure ?? row.fileName;
  return (
    <TableRow>
      <TableCell className="ps-card-inline">
        <span className="flex flex-col">
          <JobLabel row={row} place="row" />
          {sub ? <span className={SUB}>{sub}</span> : null}
        </span>
      </TableCell>
      <TableCell>
        <JobStep step={row.step} words={words} />
      </TableCell>
      <TableCell>
        <JobStatePill state={row.state} />
      </TableCell>
      <TableCell numeric>{row.attempt}</TableCell>
      <TableCell numeric>
        <JobWhen when={row.when} words={words.when} />
      </TableCell>
      <TableCell numeric>
        <JobRetryButton
          row={row}
          words={words}
          pending={pending}
          onRetry={onRetry}
        />
      </TableCell>
    </TableRow>
  );
}
// One job's row in F4's table (F4 §4): the label with its file or failure, step, state pill, attempts and when at the end, and Retry.
