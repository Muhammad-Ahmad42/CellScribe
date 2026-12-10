"use client";

import { AuthCard } from "@/components/layout/auth-card";
import { fillTemplate } from "@/lib/format";

import { useCreateWorkspace } from "../hooks/use-create-workspace";
import { useSetupSignOut } from "../hooks/use-setup-sign-out";
import { useTitleFocus } from "../hooks/use-title-focus";
import type { SetupCommonWords } from "../lib/setup-words";
import type { WorkspaceFormWords } from "../lib/workspace-form-words";
import type { Organisation } from "../schemas/organisation-schema";
import { CreateWorkspaceForm } from "./create-workspace-form";
import { SetupActions } from "./setup-actions";
import { SetupBanner } from "./setup-banner";

type CreateWorkspaceCardProps = {
  organisationId: string;
  organisation: Organisation;
  words: WorkspaceFormWords;
  common: SetupCommonWords;
  fromWorkspaces: boolean;
};

export function CreateWorkspaceCard(props: CreateWorkspaceCardProps) {
  const { organisation, words, common, fromWorkspaces } = props;
  const controls = useCreateWorkspace(props);
  const signOut = useSetupSignOut();
  useTitleFocus();
  const failed = { tone: "critical", message: common.signOutFailed } as const;
  const banner = controls.create.banner ?? (signOut.failed ? failed : null);
  const step = fillTemplate(common.step, { step: 2 });
  return (
    <AuthCard
      eyebrow={fromWorkspaces ? null : step}
      title={words.title}
      description={
        organisation.kind === "msp" ? words.lineMsp : words.lineOperator
      }
      banner={banner ? <SetupBanner {...banner} /> : null}
    >
      <CreateWorkspaceForm
        controls={controls}
        words={words}
        domain={organisation.mailbox_domain}
      />
      <SetupActions
        leaveLabel={fromWorkspaces ? common.cancel : common.back}
        onLeave={() => void controls.leave()}
        signOutLabel={common.signOut}
        busy={signOut.busy}
        onSignOut={() => void signOut.signOut()}
      />
    </AuthCard>
  );
}
// B3's card (B3 §4): the head with its step line and the line for the organisation's type, the banner slot, the form and the row.
