import { Card } from "@/components/ui/card";
import { fillTemplate } from "@/lib/format";

import type { JobsWords } from "../lib/jobs-words";
import type { JobRowView } from "../lib/jobs-view";
import { JobLabel } from "./job-label";
import { JobRetryButton } from "./job-retry-button";
import { JobStatePill } from "./job-state-pill";

type JobCardProps = {
  row: JobRowView;
  words: JobsWords;
  pending: boolean;
  onRetry: () => void;
};

export function JobCard({ row, words, pending, onRetry }: JobCardProps) {
  const line = row.step
    ? fillTemplate(words.stepLine, { step: row.step, when: row.when.text })
    : row.when.text;
  return (
    <Card
      tone="flat"
      nested
      className="flex flex-col gap-stack-tight px-card-compact-inline py-3"
    >
      <span className="flex items-center justify-between gap-2">
        <JobLabel row={row} place="card" className="font-semibold" />
        <JobStatePill state={row.state} />
      </span>
      {row.fileName ? (
        <span className="text-meta text-text-muted">{row.fileName}</span>
      ) : null}
      <span className="text-secondary tabular-nums">{line}</span>
      <span className="text-secondary tabular-nums">{row.attemptLine}</span>
      {row.failure ? (
        <span className="text-secondary text-text-muted">{row.failure}</span>
      ) : null}
      <JobRetryButton
        block
        row={row}
        words={words}
        pending={pending}
        onRetry={onRetry}
      />
    </Card>
  );
}
// One job on a phone (F4 §10): label and pill, file, "Step · when", the attempt, and a failed job's reason and Retry.
