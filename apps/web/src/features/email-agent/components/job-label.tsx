import Link from "next/link";

import { jobLabelId, type LabelPlace } from "../hooks/use-job-retry";
import type { JobRowView } from "../lib/jobs-view";

type JobLabelProps = {
  row: JobRowView;
  place: LabelPlace;
  className?: string;
};

const LINK = "rounded-sm text-primary-text focus-visible:focus-ring";

export function JobLabel({
  row,
  place,
  className = "font-medium",
}: JobLabelProps) {
  const id = jobLabelId(row.id, place);
  if (!row.link) {
    return (
      <span id={id} tabIndex={-1} className={className}>
        {row.label}
      </span>
    );
  }
  return (
    <Link id={id} href={row.link.href} className={`${LINK} ${className}`}>
      {row.label}
    </Link>
  );
}
// A job's label (F4 §7): a link to the page of the thing it works on, or plain text when none shows it; it takes focus after a retry.
