"use client";

import { fillWords } from "@/components/feedback/access-words";
import { AuthCard } from "@/components/layout/auth-card";

import type { InvitationWords } from "../lib/invitation-words";
import type { PasswordWords } from "../lib/password-words";
import type { InvitationPreview } from "../services/invitations-service";
import type { Viewer } from "../services/viewer-service";
import { sameAddress } from "../lib/same-address";
import { InvitationBanner } from "./invitation-banner";
import { InvitationBody, type InvitationControls } from "./invitation-body";

type InvitationReadyProps = {
  preview: InvitationPreview;
  viewer: Viewer | null;
  controls: InvitationControls;
  words: InvitationWords;
  password: PasswordWords;
};

export function InvitationReady(props: InvitationReadyProps) {
  const { preview, viewer, controls, words } = props;
  const mismatch = Boolean(
    viewer && (!sameAddress(viewer.email, preview.email) || controls.refused),
  );
  const shown = mismatch && viewer ? viewer.email : null;
  return (
    <AuthCard
      title={
        preview.workspace_name === null
          ? fillWords(words.organisationTitle, {
              organisation: preview.organisation_name,
            })
          : fillWords(words.title, { workspace: preview.workspace_name })
      }
      description={fillWords(words.line, {
        inviter: preview.inviter_name ?? "CellScribe",
        role: preview.role ?? "Organisation admin",
      })}
      banner={
        <InvitationBanner
          words={words}
          mismatch={shown ? { invited: preview.email, current: shown } : null}
          failure={controls.banner}
          signOutFailed={controls.signOutFailed}
        />
      }
    >
      <InvitationBody {...props} mismatch={mismatch} />
    </AuthCard>
  );
}
// A2's ready states (A2 §8): the head with who invited you, the banner slot, and the body for the person's state.
