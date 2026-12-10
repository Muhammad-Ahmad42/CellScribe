"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";

import { useSitesNeighbours } from "../hooks/use-sites-neighbours";
import { neighboursText } from "../lib/sites-view";
import type { SitesWords } from "../lib/sites-words";
import { SitesNeighbourBody } from "./sites-neighbour-body";

type SitesNeighbourListProps = {
  workspaceId: string;
  cellId: number;
  words: SitesWords;
  access: AccessWords;
};

export function SitesNeighbourList(props: SitesNeighbourListProps) {
  const { words, access } = props;
  const titleId = useId();
  const read = useSitesNeighbours(props.workspaceId, props.cellId);
  const list = read.resource.data;
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-2 border-t border-border pt-4"
    >
      <h3 id={titleId} className="text-card-heading">
        {words.neighbours.title}
        {list && list.length > 0 ? (
          <span className="ms-2 text-meta font-normal text-text-muted">
            {neighboursText(list.length, words)}
          </span>
        ) : null}
      </h3>
      <SitesNeighbourBody
        resource={read.resource}
        words={words}
        access={access}
        onRetry={read.retry}
      />
    </section>
  );
}
// J9's neighbour list in the editor (J9 §4.7): its heading with the count, read only, as hand edits wait (J9-Q4).
