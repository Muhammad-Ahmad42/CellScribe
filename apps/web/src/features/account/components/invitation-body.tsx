"use client";

import { fillWords } from "@/components/feedback/access-words";

import type { useInvitation } from "../hooks/use-invitation";
import type { InvitationWords } from "../lib/invitation-words";
import type { PasswordWords } from "../lib/password-words";
import type { InvitationPreview } from "../services/invitations-service";
import type { Viewer } from "../services/viewer-service";
import { InvitationActionBody } from "./invitation-action-body";
import { InvitationForm } from "./invitation-form";

export type InvitationControls = ReturnType<typeof useInvitation>;

type InvitationBodyProps = {
  preview: InvitationPreview;
  viewer: Viewer | null;
  mismatch: boolean;
  controls: InvitationControls;
  words: InvitationWords;
  password: PasswordWords;
};

export function InvitationBody(props: InvitationBodyProps) {
  const { preview, viewer, mismatch, controls: c, words } = props;
  const forOrganisation = preview.workspace_name === null;
  const joinLabel = forOrganisation ? words.organisationJoin : words.join;
  const joiningLabel = forOrganisation
    ? words.organisationJoining
    : words.joining;
  if (viewer && mismatch) {
    return (
      <InvitationActionBody
        label={words.signOutContinue}
        busyLabel={words.signOutContinue}
        busy={c.signingOut}
        onPress={() => void c.signOutAndContinue()}
      />
    );
  }
  if (viewer) {
    return (
      <InvitationActionBody
        text={fillWords(words.signedInAs, { email: viewer.email })}
        label={joinLabel}
        busyLabel={joiningLabel}
        busy={c.busy === "join"}
        onPress={() => void c.join()}
      />
    );
  }
  if (preview.account_exists) {
    return (
      <InvitationActionBody
        text={fillWords(words.existing, { email: preview.email })}
        label={words.signInToJoin}
        busyLabel={words.signInToJoin}
        busy={false}
        onPress={() => void c.signInToJoin(preview.email)}
      />
    );
  }
  return (
    <InvitationForm
      email={preview.email}
      words={words}
      password={props.password}
      busy={c.busy === "create"}
      savedProblem={c.passwordProblem}
      onCreate={c.createAccount}
    />
  );
}
// A2's body by state (A2 §8): sign out and continue, join, sign in to join, or the new-account form.
