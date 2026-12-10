"use client";

import Link from "next/link";

import type { AccessWords } from "@/components/feedback/access-words";
import { AuthCard } from "@/components/layout/auth-card";
import { Button } from "@/components/ui/button";

import { useChooseWorkspace } from "../hooks/use-choose-workspace";
import { useSetupSignOut } from "../hooks/use-setup-sign-out";
import { useTitleFocus } from "../hooks/use-title-focus";
import type { ChooseWords, SetupCommonWords } from "../lib/setup-words";
import { ChooseWorkspaceError } from "./choose-workspace-error";
import { SetupActions } from "./setup-actions";
import { SetupBanner } from "./setup-banner";
import { WorkspaceChoiceList } from "./workspace-choice-list";

export type ChooseWorkspaceCardProps = {
  words: ChooseWords;
  common: SetupCommonWords;
  access: AccessWords;
};

export function ChooseWorkspaceCard({
  words,
  common,
  access,
}: ChooseWorkspaceCardProps) {
  const state = useChooseWorkspace();
  useTitleFocus();
  const signOut = useSetupSignOut();
  const failed = state.status === "error";
  const ready = state.status === "ready";
  const empty = ready && state.choices.length === 0;
  const banner = signOut.failed ? (
    <SetupBanner tone="critical" message={common.signOutFailed} />
  ) : null;
  const title = failed
    ? words.errorTitle
    : empty
      ? words.emptyTitle
      : words.title;
  const line = empty
    ? state.manageHref
      ? words.emptyAdmin
      : words.emptyMember
    : failed
      ? undefined
      : words.line;
  return (
    <AuthCard title={title} description={line} banner={banner}>
      {failed ? (
        <ChooseWorkspaceError
          error={state.error}
          access={access}
          onRetry={state.retry}
        />
      ) : empty ? (
        state.manageHref ? (
          <Button asChild kind="primary" size="lg" touch block>
            <Link href={state.manageHref}>{words.manage}</Link>
          </Button>
        ) : null
      ) : (
        <WorkspaceChoiceList
          words={words}
          choices={ready ? state.choices : null}
          onOpen={state.open}
        />
      )}
      <SetupActions
        signOutLabel={common.signOut}
        busy={signOut.busy}
        onSignOut={() => void signOut.signOut()}
      />
    </AuthCard>
  );
}
// B4's card (B4 §4, §8): the list, its loading rows, the empty states, or the error, with Sign out beneath.
