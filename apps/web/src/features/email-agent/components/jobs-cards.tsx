import type { JobsWords } from "../lib/jobs-words";
import type { JobRowView } from "../lib/jobs-view";
import { JobCard } from "./job-card";

type JobsCardsProps = {
  rows: readonly JobRowView[];
  words: JobsWords;
  pending: readonly string[];
  onRetry: (row: JobRowView) => void;
};

export function JobsCards({ rows, words, pending, onRetry }: JobsCardsProps) {
  return (
    <ul className="flex flex-col gap-2 px-4 pb-4 tablet:hidden">
      {rows.map((row) => (
        <li key={row.id}>
          <JobCard
            row={row}
            words={words}
            pending={pending.includes(row.id)}
            onRetry={() => onRetry(row)}
          />
        </li>
      ))}
    </ul>
  );
}
// F4's jobs as cards on a phone (F4 §10), one list item each; the table hides at the same width.
