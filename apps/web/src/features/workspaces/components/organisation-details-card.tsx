"use client";

import { AuthCard } from "@/components/layout/auth-card";
import { fillTemplate } from "@/lib/format";

import { useOrganisationDetails } from "../hooks/use-organisation-details";
import { useSetupSignOut } from "../hooks/use-setup-sign-out";
import { useTitleFocus } from "../hooks/use-title-focus";
import type { OrganisationWords } from "../lib/organisation-words";
import type { SetupCommonWords } from "../lib/setup-words";
import type { Organisation } from "../schemas/organisation-schema";
import type { OrganisationStore } from "../store/organisation-store";
import { OrganisationDetailsForm } from "./organisation-details-form";
import { SetupActions } from "./setup-actions";
import { SetupBanner } from "./setup-banner";

type OrganisationDetailsCardProps = {
  organisationId: string;
  organisation: Organisation;
  store: OrganisationStore;
  words: OrganisationWords;
  common: SetupCommonWords;
  fromSettings: boolean;
};

export function OrganisationDetailsCard(props: OrganisationDetailsCardProps) {
  const { words, common, fromSettings } = props;
  const controls = useOrganisationDetails(props);
  const signOut = useSetupSignOut();
  useTitleFocus();
  const failed = { tone: "critical", message: common.signOutFailed } as const;
  const banner = controls.save.banner ?? (signOut.failed ? failed : null);
  const step = fillTemplate(common.step, { step: 1 });
  return (
    <AuthCard
      eyebrow={fromSettings ? null : step}
      title={words.title}
      description={words.line}
      banner={banner ? <SetupBanner {...banner} /> : null}
    >
      <OrganisationDetailsForm
        controls={controls}
        words={words}
        fromSettings={fromSettings}
      />
      <SetupActions
        leaveLabel={common.back}
        onLeave={() => void controls.back()}
        signOutLabel={common.signOut}
        busy={signOut.busy}
        onSignOut={() => void signOut.signOut()}
      />
    </AuthCard>
  );
}
// B2's card (B2 §4): the head with its step line, the banner slot, the form, and the Back and Sign out row.
