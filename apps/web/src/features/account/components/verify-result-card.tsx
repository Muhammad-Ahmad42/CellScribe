"use client";

import { AuthCard } from "@/components/layout/auth-card";
import { Button } from "@/components/ui/button";

import { useHydrated } from "../hooks/use-hydrated";
import type { VerifyWords } from "../lib/verify-words";
import { AddressLine } from "./address-line";
import { SignInLinkButton } from "./sign-in-link-button";

type VerifyResultCardProps = {
  words: VerifyWords;
  confirmed: { email: string } | null;
  onContinue(): void;
};

export function VerifyResultCard({
  words,
  confirmed,
  onContinue,
}: VerifyResultCardProps) {
  const hydrated = useHydrated();
  if (!confirmed) {
    return (
      <AuthCard
        title={words.cannotUse.title}
        description={words.cannotUse.line}
      >
        <SignInLinkButton label={words.cannotUse.action} />
      </AuthCard>
    );
  }
  return (
    <AuthCard
      title={words.confirmed.title}
      description={
        <AddressLine
          template={words.confirmed.line}
          address={confirmed.email}
        />
      }
    >
      <Button
        kind="primary"
        size="lg"
        touch
        block
        disabled={!hydrated}
        onClick={onContinue}
      >
        {words.confirmed.action}
      </Button>
    </AuthCard>
  );
}
// A3's result states (A3 §8): "Email confirmed" with Continue to CellScribe, or "This link can't be used" with Go to sign in.
