"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";

import { useWorkspaceAccess } from "../hooks/use-workspace-access";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import { AccessHeader } from "./access-header";
import { AddMemberForm } from "./add-member-form";
import { WorkspaceAccessBody } from "./workspace-access-body";

export type WorkspaceAccessPageProps = {
  organisationId: string;
  words: WorkspaceAccessWords;
  access: AccessWords;
};

export function WorkspaceAccessPage(props: WorkspaceAccessPageProps) {
  const { organisationId, words, access } = props;
  const { add, addButton, panel, ...state } = useWorkspaceAccess(
    organisationId,
    words,
    access,
  );
  const { query, context, read } = state;
  const { error } = read.resource;
  if (showsInPlace(error)) {
    const failure = { workspaceId: null, page: words.page.title };
    return <FailedInPlace {...failure} error={error} access={access} />;
  }
  const organisation = context.organisationName;
  return (
    <>
      <AccessHeader
        words={words.page}
        organisation={organisation}
        addRef={addButton}
        onAdd={add.show}
      />
      {add.open ? (
        <AddMemberForm
          {...{ organisationId, organisation, words, access }}
          workspace={query.workspace}
          canInvite={context.canInvite}
          store={read.store}
          onClose={add.close}
        />
      ) : null}
      <WorkspaceAccessBody
        {...{ words, access, panel, state }}
        onAdd={add.show}
      />
    </>
  );
}
// I2 Workspace access (I2 §4): the header, the add form while open, then the list's body; A8 in place when the list answers 403.
