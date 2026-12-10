"use client";

import { showsInPlace } from "@/components/feedback/failed-in-place";
import { PartError } from "@/components/feedback/part-error";
import { fillTemplate } from "@/lib/format";
import { useDocumentTitle } from "@/lib/frame/use-document-title";
import { useZoneClock } from "@/lib/reads";

import { useLoadHealth } from "../hooks/use-load-health";
import { loadPeriod } from "../lib/load-health-view";
import { DataHealthContent } from "./data-health-content";
import type { DataHealthPageProps } from "./data-health-page";
import { DataHealthSkeleton } from "./data-health-skeleton";
import { RunFailure } from "./run-failure";

export function DataHealthBody(props: DataHealthPageProps) {
  const { workspaceId, loadId, page, words, access } = props;
  const { resource, retry } = useLoadHealth(workspaceId, loadId);
  const clock = useZoneClock(workspaceId);
  const load = resource.data;
  const { error } = resource;
  useDocumentTitle(
    load ? fillTemplate(words.document, { period: loadPeriod(load) }) : null,
  );
  if (!load && showsInPlace(error)) {
    const failure = { workspaceId, page, error, access };
    return <RunFailure {...failure} title={words.error} onRetry={retry} />;
  }
  if (!load && resource.status !== "error") return <DataHealthSkeleton />;
  if (!load) {
    return (
      <>
        <h1 className="sr-only">{page}</h1>
        <PartError
          title={words.error}
          error={error}
          access={access}
          onRetry={retry}
        />
      </>
    );
  }
  return (
    <DataHealthContent
      {...{ workspaceId, loadId, load, clock, words, access }}
      crumbsLabel={props.crumbsLabel}
      listLabel={props.listLabel}
      onRefresh={retry}
    />
  );
}
// E4's read of one load (E4 §8): the skeleton, A8 or A9 in place, the page error with its reference, or the page.
