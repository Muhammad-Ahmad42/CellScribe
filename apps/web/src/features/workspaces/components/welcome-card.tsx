"use client";

import type { AccessWords } from "@/components/feedback/access-words";

import type { SetupCommonWords, WelcomeWords } from "../lib/setup-words";
import { SetupGate } from "./setup-gate";
import { SetupSkeleton } from "./setup-skeleton";
import { WelcomeBody } from "./welcome-body";

export type WelcomeCardProps = {
  organisationId: string;
  page: string;
  words: WelcomeWords;
  common: SetupCommonWords;
  access: AccessWords;
};

export function WelcomeCard({
  organisationId,
  page,
  words,
  common,
  access,
}: WelcomeCardProps) {
  return (
    <SetupGate
      id="onboarding.welcome"
      page={page}
      access={access}
      errorTitle={words.errorTitle}
      skeleton={<SetupSkeleton label={words.loading} kind="welcome" />}
    >
      <WelcomeBody
        organisationId={organisationId}
        words={words}
        common={common}
      />
    </SetupGate>
  );
}
// B1 (B1 §8): the gate with its loading card and error, then A8 or A9 in place, then the welcome card.
