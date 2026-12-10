"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import { groupVisits } from "../lib/visits-view";
import type { VisitRowProps } from "../lib/visits-row-props";
import type { VisitList, VisitsMoreState } from "../store/visits-store";
import { VisitsEmpty, type EmptyKind } from "./visits-empty";
import { VisitsEngineerCard } from "./visits-engineer-card";
import { VisitsSkeleton } from "./visits-skeleton";

export type VisitsBodyProps = Omit<VisitRowProps, "visit"> & {
  resource: Resource<VisitList>;
  more: VisitsMoreState;
  access: AccessWords;
  dayText: string;
  emptyKind: EmptyKind;
  canPlan: boolean;
  onPlan: () => void;
  onClear: () => void;
  onRetry: () => void;
  onMore: () => void;
};

export function VisitsBody(props: VisitsBodyProps) {
  const { resource, more, words, access, dayText } = props;
  if (resource.status === "error") {
    return (
      <PartError
        title={words.error}
        error={resource.error}
        access={access}
        onRetry={props.onRetry}
      />
    );
  }
  if (!resource.data) return <VisitsSkeleton label={words.loading} />;
  if (resource.status === "empty") {
    const { emptyKind: kind, canPlan, onPlan, onClear } = props;
    return (
      <VisitsEmpty {...{ kind, dayText, words, canPlan, onPlan, onClear }} />
    );
  }
  const cards = groupVisits(resource.data.rows);
  const hasMore = Boolean(resource.data.next_cursor);
  const { workspaceId, zone, people, onAssign } = props;
  return (
    <div className="flex flex-col gap-4">
      {cards.map((card, index) => (
        <VisitsEngineerCard
          key={card.key}
          {...{ workspaceId, zone, words, people, onAssign, dayText }}
          card={card}
          more={{
            shown: hasMore && index === cards.length - 1,
            loading: more.status === "loading",
            failed: more.status === "error",
            onMore: props.onMore,
          }}
        />
      ))}
    </div>
  );
}
// The list column's body (K13 §8): loading, the error with Retry, an empty state, or one card per engineer with visits.
