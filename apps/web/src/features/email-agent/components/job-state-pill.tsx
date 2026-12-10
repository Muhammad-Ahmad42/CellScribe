import { Pill } from "@/components/ui/pill";

import type { JobRowView } from "../lib/jobs-view";

type JobStatePillProps = { state: JobRowView["state"] };

export function JobStatePill({ state }: JobStatePillProps) {
  return (
    <Pill tone={state.tone} icon={state.icon}>
      {state.word}
    </Pill>
  );
}
// A job's state as a pill (F4 §8): its icon and word, so the state never rests on colour.
