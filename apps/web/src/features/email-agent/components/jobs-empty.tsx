import { Button } from "@/components/ui/button";

import type { JobsWords } from "../lib/jobs-words";
import type { JobStateFilter } from "../services/jobs-service";

type JobsEmptyProps = {
  words: JobsWords;
  state: JobStateFilter | null;
  onClear: () => void;
};

export function JobsEmpty({ words, state, onClear }: JobsEmptyProps) {
  const { empty } = words;
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline pb-card-block">
      <span className="font-semibold">
        {state ? empty.filteredTitle[state] : empty.title}
      </span>
      <span className="text-meta text-text-muted">
        {state ? empty.filteredLine : empty.line}
      </span>
      {state ? (
        <Button size="sm" onClick={onClear}>
          {empty.showAll}
        </Button>
      ) : null}
    </div>
  );
}
// F4's two empty states (F4 §8): nothing in the queue, or the chosen state matches nothing, with "Show all jobs".
