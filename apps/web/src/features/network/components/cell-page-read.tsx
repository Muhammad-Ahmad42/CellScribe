"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { displayName } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame";
import { useWorkspace } from "@/lib/session";

import { useCell } from "../hooks/use-cell-page-reads";
import { fill } from "../lib/cell-page-figures";
import type { CellPageWords } from "../lib/cell-page-words";
import { CellPageBody } from "./cell-page-body";
import { CellPageSkeleton } from "./cell-page-skeleton";

type CellPageReadProps = {
  workspaceId: string;
  id: number;
  page: string;
  words: CellPageWords;
  access: AccessWords;
};

export function CellPageRead(props: CellPageReadProps) {
  const { workspaceId, id, page, words, access } = props;
  const read = useCell(workspaceId, id);
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const { resource } = read;
  const cell = resource.data;
  useDocumentTitle(
    cell && fill(words.documentTitle, { cell: displayName(cell.name) }),
  );
  if (showsInPlace(resource.error)) {
    return (
      <FailedInPlace
        workspaceId={workspaceId}
        error={resource.error}
        access={access}
      />
    );
  }
  if (resource.status === "error") {
    return (
      <>
        <h1 className="sr-only">{page}</h1>
        <PartError
          title={words.error}
          error={resource.error}
          access={access}
          onRetry={read.retry}
        />
      </>
    );
  }
  if (!cell) return <CellPageSkeleton />;
  return <CellPageBody {...{ workspaceId, cell, zone, words, access }} />;
}
// D5's cell read (D5 §8): A9 or A8 in place for 404 and 403, the page's error with Retry, the skeleton, then the body.
