import { ViewOnlyBanner } from "@/components/feedback/view-only-banner";

import type { JobsWords } from "../lib/jobs-words";

export function ViewOnlyJobsBanner({ words }: { words: JobsWords }) {
  return (
    <ViewOnlyBanner lead={words.viewOnlyLead}>{words.viewOnly}</ViewOnlyBanner>
  );
}
// F4's view-only line (F4 §8) above the table, for a person without the capability to retry a job.
