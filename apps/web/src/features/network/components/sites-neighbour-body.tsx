"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { displayName } from "@/lib/format";
import type { Resource } from "@/lib/store";

import type { SitesWords } from "../lib/sites-words";
import type { CellNeighbour } from "../schemas/sites-schema";

type SitesNeighbourBodyProps = {
  resource: Resource<CellNeighbour[]>;
  words: SitesWords;
  access: AccessWords;
  onRetry: () => void;
};

export function SitesNeighbourBody(props: SitesNeighbourBodyProps) {
  const { resource, words, access } = props;
  const copy = words.neighbours;
  const list = resource.data;
  if (resource.status === "error") {
    const { error } = resource;
    const title = copy.errorTitle;
    return (
      <PartError nested {...{ title, error, access }} onRetry={props.onRetry} />
    );
  }
  if (!list) {
    return (
      <span aria-busy="true" className="flex flex-col gap-2">
        <VisuallyHidden role="status">{copy.loading}</VisuallyHidden>
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </span>
    );
  }
  if (list.length === 0) {
    return <p className="text-secondary text-text-muted">{copy.none}</p>;
  }
  return (
    <ul className="m-0 flex list-none flex-col gap-1 p-0 text-secondary">
      {list.map((each) => (
        <li key={each.cell.id} className="flex justify-between gap-2">
          <span>{displayName(each.cell.name)}</span>
          <span className="text-text-muted tabular-nums">
            {each.site ?? words.values.dash}
          </span>
        </li>
      ))}
    </ul>
  );
}
// The neighbour list's body (J9 §8): its error with Retry, two lines loading, "No neighbours", or each neighbour with its site.
