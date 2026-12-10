"use client";

import { fillTemplate } from "@/lib/format";

import { type useSetup, useSetupWorkspace } from "../hooks/use-setup";
import { optionalOpen } from "../lib/running-lines";
import type { SetupChecklistWords } from "../lib/setup-checklist-words";
import type { Setup } from "../schemas/setup-schema";
import { OptionalStepsBanner } from "./optional-steps-banner";
import { RunningCards } from "./running-cards";
import { SetupCompleteHeader } from "./setup-complete-header";

type SetupRunningProps = {
  setup: Setup;
  read: ReturnType<typeof useSetup>;
  workspaceId: string;
  words: SetupChecklistWords;
  retryLabel: string;
};

export function SetupRunning(props: SetupRunningProps) {
  const { setup, read, workspaceId, words, retryLabel } = props;
  const { complete } = words;
  const { name: workspace, zone } = useSetupWorkspace(workspaceId);
  const open = optionalOpen(setup);
  return (
    <>
      <SetupCompleteHeader
        {...{ workspaceId, words }}
        meta={fillTemplate(complete.meta, { workspace, zone })}
        optionalOpen={open > 0}
      />
      {open > 0 ? <OptionalStepsBanner count={open} words={complete} /> : null}
      <RunningCards
        {...{ setup, workspaceId, zone, retryLabel }}
        words={complete}
        busy={read.resource.refreshing}
        onRetry={read.retry}
      />
    </>
  );
}
// B7 once the required steps are done (B7 §4): the header, the open optional steps, and the three cards of what now runs.
