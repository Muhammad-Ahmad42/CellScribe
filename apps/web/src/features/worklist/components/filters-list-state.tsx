import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { Resource } from "@/lib/store";

import { fillWords } from "../lib/format-figures";
import type { FilterList, FiltersWords } from "../lib/filters-words";

type FiltersListStateProps<T> = {
  list: FilterList;
  resource: Resource<T>;
  shape: "select" | "rows";
  words: FiltersWords;
  onRetry: () => void;
  children: (data: T) => ReactNode;
};

function Waiting({ shape }: { shape: "select" | "rows" }) {
  if (shape === "select") return <Skeleton className="h-control w-full" />;
  return (
    <span className="flex flex-col gap-2">
      <Skeleton className="h-6 w-full" />
      <Skeleton className="h-6 w-full" />
      <Skeleton className="h-6 w-full" />
    </span>
  );
}

export function FiltersListState<T>(props: FiltersListStateProps<T>) {
  const { list, resource, shape, words, onRetry, children } = props;
  const { own, states } = words;
  if (resource.data && resource.status === "ready") {
    return <>{children(resource.data)}</>;
  }
  if (resource.status === "empty") {
    return <p className="text-meta text-text-muted">{own.none[list]}</p>;
  }
  if (resource.status === "error" && resource.error) {
    const seconds = resource.error.retryAfter;
    const line = seconds
      ? fillWords(states.cause.rateLimited, { seconds })
      : own.failed[list];
    return (
      <div role="alert" className="flex flex-wrap items-center gap-2">
        <span className="text-meta text-text-muted">{line}</span>
        <Button kind="tertiary" size="sm" onClick={onRetry}>
          {own.retry}
        </Button>
      </div>
    );
  }
  return (
    <div aria-busy="true">
      <Waiting shape={shape} />
    </div>
  );
}
// One O15 list's state in its own field (O15 §8): a skeleton while it loads, its error with Retry, its empty line, or the field.
