import { EmptyState } from "@/components/feedback/empty-state";
import { fillTemplate } from "@/lib/format";

import type { VisitsWords } from "../lib/visits-words";

export type EmptyKind = "never" | "day" | "filtered" | "own";

type VisitsEmptyProps = {
  kind: EmptyKind;
  dayText: string;
  words: VisitsWords;
  canPlan: boolean;
  onPlan: () => void;
  onClear: () => void;
};

export function VisitsEmpty(props: VisitsEmptyProps) {
  const { kind, dayText, words, canPlan } = props;
  const { empty } = words;
  const values = { day: dayText };
  if (kind === "filtered") {
    return (
      <EmptyState
        title={fillTemplate(empty.filteredTitle, values)}
        description={empty.filteredLine}
        actionLabel={words.filters.clear}
        onAction={props.onClear}
      />
    );
  }
  if (kind === "own") {
    return (
      <EmptyState
        title={fillTemplate(empty.ownTitle, values)}
        description={empty.ownLine}
      />
    );
  }
  const never = kind === "never";
  const title = never ? empty.neverTitle : fillTemplate(empty.dayTitle, values);
  const description = never ? empty.neverLine : empty.dayLine;
  return canPlan ? (
    <EmptyState
      title={title}
      description={description}
      actionLabel={empty.plan}
      onAction={props.onPlan}
    />
  ) : (
    <EmptyState title={title} description={description} />
  );
}
// K13's four empty states (K13 §8): no visits ever, none that day, none matching the filters, and none for a field engineer.
