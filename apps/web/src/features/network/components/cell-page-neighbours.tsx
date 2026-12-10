"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { displayName } from "@/lib/format";

import { useCellNeighbours } from "../hooks/use-cell-page-reads";
import type { CellDetail } from "../lib/cell-page-types";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageNeighbourList } from "./cell-page-neighbour-list";
import { CellPageNoNeighbours } from "./cell-page-no-neighbours";
import { CellPageRowsSkeleton } from "./cell-page-rows-skeleton";

type CellPageNeighboursProps = {
  workspaceId: string;
  cell: CellDetail;
  words: CellPageWords;
  access: PartErrorWords;
};

export function CellPageNeighbours(props: CellPageNeighboursProps) {
  const { workspaceId, cell, words, access } = props;
  const read = useCellNeighbours(workspaceId, cell.id, true);
  const { resource } = read;
  if (resource.status === "error") {
    return (
      <PartError
        title={words.neighbours.error}
        error={resource.error}
        access={access}
        onRetry={read.retry}
      />
    );
  }
  if (resource.status === "empty") {
    return (
      <CellPageNoNeighbours
        workspaceId={workspaceId}
        name={displayName(cell.name)}
        words={words.neighbours}
      />
    );
  }
  if (!resource.data) {
    return (
      <Card padding="none">
        <CellPageRowsSkeleton />
      </Card>
    );
  }
  return (
    <CellPageNeighbourList
      workspaceId={workspaceId}
      cell={cell}
      list={resource.data}
      words={words}
    />
  );
}
// D5's Neighbours and handover (D5 §4, §8): the day's list and findings, its loading rows, its own error, or the empty form.
