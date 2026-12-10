import { FilterBar } from "@/components/ui/filter-bar";
import { FilterSelect } from "@/components/ui/filter-select";
import { Skeleton } from "@/components/ui/skeleton";

import type { ChangesWords } from "../lib/changes-words";
import {
  CHANGES_VERDICTS,
  type ChangeCounts,
  type ChangesVerdict,
} from "../schemas/changes-schema";

type ChangesVerdictChipsProps = {
  counts: ChangeCounts | null;
  verdict: ChangesVerdict | null;
  words: ChangesWords;
  onChoose: (verdict: ChangesVerdict | null) => void;
};

const ALL = "all";

export function ChangesVerdictChips(props: ChangesVerdictChipsProps) {
  const { counts, verdict, words, onChoose } = props;
  const { chips } = words;
  if (!counts) {
    return <Skeleton className="h-control w-1/4" aria-busy="true" />;
  }
  const keys = ["all", ...CHANGES_VERDICTS] as const;
  const options = keys.map((key) => ({
    value: key,
    label: chips[key],
    count: counts[key],
  }));
  return (
    <FilterBar>
      <FilterSelect
        label={chips.label}
        options={options}
        value={verdict ?? ALL}
        onValueChange={(next) =>
          onChoose(next === ALL ? null : (next as ChangesVerdict))
        }
      />
    </FilterBar>
  );
}
// D9's verdict filter (D9 §4, §7; P257): a labelled dropdown of the five verdicts with their counts, for ?verdict=.
