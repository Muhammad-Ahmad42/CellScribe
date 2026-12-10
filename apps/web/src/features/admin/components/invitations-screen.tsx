"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";

import { useInviteOpener } from "../hooks/use-invite-opener";
import { useListToasts } from "../hooks/use-list-toasts";
import { useWorkspaceInvitations } from "../hooks/use-workspace-invitations";
import type { InvitationWords } from "../lib/invitation-words";
import { InvitationsHeader } from "./invitations-header";
import { InvitationsPanel } from "./invitations-panel";
import { InvitePeople } from "./invite-people";
import { JoiningStepsCard } from "./joining-steps-card";

export type InvitationsScreenProps = {
  words: InvitationWords;
  access: AccessWords;
};

export function InvitationsScreen({ words, access }: InvitationsScreenProps) {
  const read = useWorkspaceInvitations();
  const invite = useInviteOpener();
  const { page } = words;
  const { resource, workspaceId, organisationId } = read;
  useListToasts(read, words.page.errorTitle, access);
  if (showsInPlace(resource.error)) {
    const { error } = resource;
    return (
      <FailedInPlace {...{ workspaceId, page: page.title, error, access }} />
    );
  }
  const back = resource.data?.withheld.find((a) => a.action === "open_setup");
  return (
    <>
      <InvitationsHeader
        words={page}
        workspaceId={workspaceId}
        workspaceName={read.workspaceName}
        waiting={resource.status === "idle" || resource.status === "loading"}
        backReason={back?.reason ?? null}
        inviteRef={invite.header}
        onInvite={invite.open}
      />
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          <InvitationsPanel
            words={page}
            access={access}
            read={read}
            onInvite={invite.open}
          />
        </div>
        <JoiningStepsCard
          words={page.side}
          zone={read.zone}
          organisationId={organisationId}
        />
      </div>
      {invite.opened && organisationId ? (
        <InvitePeople
          words={words.invite}
          organisationId={organisationId}
          workspaceId={workspaceId}
          onClose={invite.close}
          onSent={() => {
            void read.reload();
            invite.sent();
          }}
        />
      ) : null}
    </>
  );
}
// B6 Invite your team (B6 §4): the header, the invitations and the side card, O12 over them, or A8 in place when the list answers 403.
