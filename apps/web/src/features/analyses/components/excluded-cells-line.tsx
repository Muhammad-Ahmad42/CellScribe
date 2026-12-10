import { Button } from "@/components/ui/button";
import { pluralTemplate } from "@/lib/format";

import type { StartWords } from "../lib/start-words";

type ExcludedCellsLineProps = {
  count: number;
  words: StartWords["cells"];
  onInclude: () => void;
};

export function ExcludedCellsLine({
  count,
  words,
  onInclude,
}: ExcludedCellsLineProps) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-secondary text-text-muted">
      {pluralTemplate(words.excluded, count)}
      <Button kind="tertiary" size="sm" onClick={onInclude}>
        {words.includeAgain}
      </Button>
    </p>
  );
}
// E2's line for the cells E4 left out (E2 §4, §7): how many, and "Include them again", which drops them from the address.
