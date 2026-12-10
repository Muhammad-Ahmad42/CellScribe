"use client";

import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import type { AccessWords } from "@/components/feedback/access-words";

import { useCreatedBanner } from "../hooks/use-created-banner";
import { useSetup, useSetupWorkspace } from "../hooks/use-setup";
import type { SetupChecklistWords } from "../lib/setup-checklist-words";
import { SetupChecklistBody } from "./setup-checklist-body";
import { SetupReadyBanner } from "./setup-ready-banner";

export type SetupChecklistProps = {
  workspaceId: string;
  page: string;
  words: SetupChecklistWords;
  access: AccessWords;
};

export function SetupChecklist(props: SetupChecklistProps) {
  const { workspaceId, page, words, access } = props;
  const read = useSetup(workspaceId);
  const workspace = useSetupWorkspace(workspaceId);
  const created = useCreatedBanner();
  const { data, error } = read.resource;
  if (!data && showsInPlace(error)) {
    return <FailedInPlace {...{ workspaceId, page, error, access }} />;
  }
  return (
    <>
      {created ? (
        <SetupReadyBanner workspace={workspace.name} words={words.checklist} />
      ) : null}
      <SetupChecklistBody
        {...{ read, workspaceId, workspace, words, access }}
      />
    </>
  );
}
// B5 Setup checklist (B5 §4, §8): A8 or A9 in place, the ready banner after B3, then the checklist by its state.
