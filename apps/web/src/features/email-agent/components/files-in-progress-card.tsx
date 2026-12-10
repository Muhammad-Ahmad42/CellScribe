"use client";

import { useId } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import type { ZoneClock } from "@/lib/format";
import type { Resource } from "@/lib/store";

import type { JobsWords } from "../lib/jobs-words";
import type { JobsSummary } from "../schemas/job-schema";
import { FilesInProgressRows } from "./files-in-progress-rows";

type FilesCardProps = {
  workspaceId: string;
  words: JobsWords;
  access: AccessWords;
  clock: ZoneClock;
  resource: Resource<JobsSummary>;
  onRetry: () => void;
};

const SIDE =
  "min-w-0 grow basis-split-side max-wide:basis-full wide:max-w-list-side-wide";

export function FilesInProgressCard(props: FilesCardProps) {
  const { words, access, resource, workspaceId, clock, onRetry } = props;
  const headingId = useId();
  if (resource.status === "error") {
    return (
      <PartError
        title={words.side.error}
        error={resource.error}
        access={access}
        onRetry={onRetry}
        className={SIDE}
      />
    );
  }
  const data = resource.data;
  return (
    <Card
      asChild
      padding="screen"
      className={`${SIDE} flex flex-col gap-card-tight`}
    >
      <aside aria-labelledby={headingId} aria-busy={data ? undefined : true}>
        <div className="flex flex-col gap-stack-text">
          <h2 id={headingId} className="text-card-heading">
            {words.side.title}
          </h2>
          <span className="text-meta text-text-muted">{words.side.line}</span>
        </div>
        {data ? (
          <FilesInProgressRows
            {...{ words, workspaceId, clock }}
            files={data.files_in_progress}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {[0, 1, 2].map((row) => (
              <Skeleton key={row} className="h-table-row-compact w-full" />
            ))}
          </div>
        )}
      </aside>
    </Card>
  );
}
// F4's side card (F4 §4): the files in progress, each a link to E4 when it has a load; it fails alone, with its own Retry.
