"use client";

import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import { useSetup } from "../hooks/use-setup";
import type { SetupChecklistWords } from "../lib/setup-checklist-words";
import { SetupCompleteSkeleton } from "./setup-complete-skeleton";
import { SetupNotFinished } from "./setup-not-finished";
import { SetupRunning } from "./setup-running";

export type SetupCompleteProps = {
  workspaceId: string;
  page: string;
  words: SetupChecklistWords;
  access: AccessWords;
};

export function SetupCompleteSummary(props: SetupCompleteProps) {
  const { workspaceId, page, words, access } = props;
  const read = useSetup(workspaceId);
  const { data: setup, status, error } = read.resource;
  if (setup && !setup.required_done) {
    return <SetupNotFinished {...{ workspaceId }} words={words.complete} />;
  }
  if (setup) {
    const retryLabel = access.retry;
    return (
      <SetupRunning {...{ setup, read, workspaceId, words, retryLabel }} />
    );
  }
  if (showsInPlace(error)) {
    return <FailedInPlace {...{ workspaceId, page, error, access }} />;
  }
  if (status !== "error") {
    return <SetupCompleteSkeleton {...{ workspaceId, words }} />;
  }
  return (
    <>
      <h1 className="sr-only">{page}</h1>
      <PartError
        title={words.complete.errorTitle}
        {...{ error, access }}
        onRetry={read.retry}
      />
    </>
  );
}
// B7 Setup complete (B7 §4, §8): what now runs, or its skeleton, its error, A8 or A9 in place, or the way back to unfinished steps.
