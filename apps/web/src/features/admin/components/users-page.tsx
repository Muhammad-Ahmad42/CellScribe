"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import {
  FailedInPlace,
  showsInPlace,
} from "@/components/feedback/failed-in-place";
import { fillTemplate } from "@/lib/format";

import { useInviteOpener } from "../hooks/use-invite-opener";
import { useUsersConfirm } from "../hooks/use-users-confirm";
import { useUsersContext } from "../hooks/use-users-context";
import { useUsersLists } from "../hooks/use-users-lists";
import { useUsersQuery } from "../hooks/use-users-query";
import { useUsersWrites } from "../hooks/use-users-writes";
import type { UsersWords } from "../lib/users-words";
import { InvitePeople } from "./invite-people";
import { OrganisationInvitationsPanel } from "./organisation-invitations-panel";
import { PeoplePanel } from "./people-panel";
import { UsersConfirm } from "./users-confirm";
import { UsersHeader } from "./users-header";
import { UsersTabs } from "./users-tabs";

export type UsersPageProps = { words: UsersWords; access: AccessWords };

export function UsersPage({ words, access }: UsersPageProps) {
  const { page } = words;
  const context = useUsersContext();
  const { organisationId, organisationName: organisation, zone } = context;
  const lists = useUsersLists(organisationId);
  const query = useUsersQuery();
  const invite = useInviteOpener();
  const writes = useUsersWrites(page, lists, organisationId ?? "");
  const confirm = useUsersConfirm((asked) =>
    asked.kind === "deactivate"
      ? writes.person(asked.person, "deactivate")
      : writes.invitation(asked.invitation, "withdraw"),
  );
  const denied = [
    lists.people.resource.error,
    lists.invitations.resource.error,
  ].find(showsInPlace);
  if (denied) {
    return (
      <FailedInPlace
        workspaceId={null}
        page={page.title}
        error={denied}
        access={access}
      />
    );
  }
  const hint = fillTemplate(page.hint, { zone, offset: context.offset });
  const shared = { words: page, access, organisation, zone, busy: writes.busy };
  const people = (
    <PeoplePanel
      {...shared}
      list={lists.people}
      meId={context.meId}
      onAction={(person, action, from) =>
        action === "deactivate"
          ? confirm.ask({ kind: "deactivate", person }, from)
          : void writes.person(person, action)
      }
    />
  );
  const invitations = (
    <OrganisationInvitationsPanel
      {...shared}
      list={lists.invitations}
      onInvite={invite.open}
      onAction={(invitation, action, from) =>
        action === "withdraw"
          ? confirm.ask({ kind: "withdraw", invitation }, from)
          : void writes.invitation(invitation, action)
      }
    />
  );
  return (
    <>
      <UsersHeader
        words={page}
        organisation={organisation}
        inviteRef={invite.header}
        onInvite={invite.open}
      />
      <UsersTabs
        words={page.tabs}
        tab={query.tab}
        onTab={query.chooseTab}
        hint={hint}
        counts={{
          people: lists.people.resource,
          invitations: lists.invitations.resource,
        }}
        panels={{ people, invitations }}
      />
      <UsersConfirm
        words={page}
        confirmation={confirm.asked}
        organisation={organisation}
        zone={zone}
        onConfirm={confirm.confirm}
        onClose={confirm.close}
      />
      {invite.opened && organisationId ? (
        <InvitePeople
          words={words.invite}
          organisationId={organisationId}
          workspaceId={null}
          onClose={invite.close}
          onSent={() => {
            query.chooseTab("invitations");
            void lists.invitations.reload();
            invite.sent();
          }}
        />
      ) : null}
    </>
  );
}
// J3 Users (J3 §4): the header, People and Invitations in tabs, O13 for deactivate and withdraw, O12 to invite, or A8 on a 403.
