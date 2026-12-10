"use client";

import Link from "next/link";

import { AuthCard } from "@/components/layout/auth-card";
import { Button } from "@/components/ui/button";
import { fillTemplate, pluralTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useCan, useMe } from "@/lib/session";

import { useOrganisation } from "../hooks/use-organisation";
import { useSetupSignOut } from "../hooks/use-setup-sign-out";
import { useTitleFocus } from "../hooks/use-title-focus";
import type { SetupCommonWords, WelcomeWords } from "../lib/setup-words";
import { SetupActions } from "./setup-actions";
import { SetupBanner } from "./setup-banner";
import { SetupStepsAhead } from "./setup-steps-ahead";

type WelcomeBodyProps = {
  organisationId: string;
  words: WelcomeWords;
  common: SetupCommonWords;
};

export function WelcomeBody({
  organisationId,
  words,
  common,
}: WelcomeBodyProps) {
  const me = useMe();
  const { resource } = useOrganisation(organisationId);
  const canManage = useCan("workspaces.read");
  const signOut = useSetupSignOut();
  useTitleFocus();
  const name = me?.organisations.find(({ id }) => id === organisationId)?.name;
  const count = resource.data?.workspace_count ?? 0;
  const organisation = name ?? "";
  return (
    <AuthCard
      title={fillTemplate(words.title, { name: me?.user.display_name ?? "" })}
      description={fillTemplate(words.line, { organisation })}
      banner={
        signOut.failed ? (
          <SetupBanner tone="critical" message={common.signOutFailed} />
        ) : null
      }
    >
      <SetupStepsAhead words={words} />
      {count > 0 ? (
        <p className="text-secondary text-text-muted">
          {pluralTemplate(
            { one: words.alreadyOne, other: words.alreadyOther },
            count,
            { organisation },
          )}
        </p>
      ) : null}
      {count > 0 && canManage ? (
        <Button asChild kind="tertiary" touch>
          <Link href={hrefFor("organisation.workspaces", { organisationId })}>
            {words.manage}
          </Link>
        </Button>
      ) : null}
      <Button asChild kind="primary" size="lg" touch block>
        <Link href={hrefFor("onboarding.organisation", { organisationId })}>
          {words.start}
        </Link>
      </Button>
      <SetupActions
        signOutLabel={common.signOut}
        busy={signOut.busy}
        onSignOut={() => void signOut.signOut()}
      />
    </AuthCard>
  );
}
// B1's card (B1 §4, §8): the greeting, the steps ahead, the Q1 line for an organisation with workspaces, Start setup and Sign out.
