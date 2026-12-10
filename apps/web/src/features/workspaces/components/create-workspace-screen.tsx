"use client";

import {
  CreateWorkspaceBody,
  type CreateWorkspaceBodyProps,
} from "./create-workspace-body";
import { SetupGate } from "./setup-gate";
import { SetupSkeleton } from "./setup-skeleton";

export function CreateWorkspaceScreen(props: CreateWorkspaceBodyProps) {
  const { page, words, access } = props;
  return (
    <SetupGate
      id="onboarding.createWorkspace"
      page={page}
      access={access}
      errorTitle={words.errorTitle}
      skeleton={<SetupSkeleton label={words.loading} kind="form" fields={5} />}
    >
      <CreateWorkspaceBody {...props} />
    </SetupGate>
  );
}
// B3 (B3 §8): the gate with its loading card and error, then A8 or A9 in place, then the workspace form.
