"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";

import type { useSetup } from "../hooks/use-setup";
import type { SetupChecklistWords } from "../lib/setup-checklist-words";
import { SetupChecklistFailed } from "./setup-checklist-failed";
import { SetupChecklistSkeleton } from "./setup-checklist-skeleton";
import { SetupHeader } from "./setup-header";
import { SetupStepList } from "./setup-step-list";
import { WorkspaceMailboxBody } from "./workspace-mailbox-body";
import { WorkspaceMailboxCard } from "./workspace-mailbox-card";

type SetupChecklistBodyProps = {
  read: ReturnType<typeof useSetup>;
  workspaceId: string;
  workspace: { name: string; zone: string };
  words: SetupChecklistWords;
  access: PartErrorWords;
};

export function SetupChecklistBody(props: SetupChecklistBodyProps) {
  const { read, workspaceId, workspace, words, access } = props;
  const { data: setup, status, error } = read.resource;
  if (!setup) {
    return status === "error" ? (
      <SetupChecklistFailed
        {...{ error, words, access }}
        onRetry={read.retry}
      />
    ) : (
      <SetupChecklistSkeleton words={words} />
    );
  }
  const { zone } = workspace;
  const shared = { setup, workspaceId, zone, toasts: words.toasts };
  return (
    <>
      <SetupHeader
        {...{ setup, workspaceId }}
        workspace={workspace.name}
        words={words.checklist}
      />
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-3">
          <SetupStepList {...shared} words={words.checklist} />
        </div>
        <WorkspaceMailboxCard words={words.mailbox}>
          <WorkspaceMailboxBody {...shared} words={words.mailbox} />
        </WorkspaceMailboxCard>
      </div>
    </>
  );
}
// B5's data states (B5 §8): its skeleton, its error, or the header with the steps beside the mailbox.
