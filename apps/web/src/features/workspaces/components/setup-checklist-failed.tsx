"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { PageHeader } from "@/components/layout/page-header";
import type { AppError } from "@/lib/errors";

import type { SetupChecklistWords } from "../lib/setup-checklist-words";
import { WorkspaceMailboxCard } from "./workspace-mailbox-card";

type SetupChecklistFailedProps = {
  error: AppError | null;
  words: SetupChecklistWords;
  access: PartErrorWords;
  onRetry: () => void;
};

export function SetupChecklistFailed(props: SetupChecklistFailedProps) {
  const { error, words, access, onRetry } = props;
  return (
    <>
      <PageHeader title={words.checklist.title} />
      <div className="flex flex-wrap items-start gap-page-region">
        <PartError
          className="grow-2 basis-detail-main"
          title={words.checklist.errorTitle}
          error={error}
          access={access}
          onRetry={onRetry}
        />
        <WorkspaceMailboxCard words={words.mailbox}>
          <p className="text-secondary text-text-muted">
            {words.mailbox.errorTitle}
          </p>
        </WorkspaceMailboxCard>
      </div>
    </>
  );
}
// B5 when its read fails (B5 §8): the error with the one Retry in the list's column, and the side card saying it could not load.
