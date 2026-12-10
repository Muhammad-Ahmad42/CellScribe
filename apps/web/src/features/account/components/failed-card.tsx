"use client";

import { AuthCard } from "@/components/layout/auth-card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { usePublicSettings } from "@/lib/session";

import { failedKindOf, wellFormedReference } from "../lib/failed-state";
import type { FailedWords } from "../lib/failed-words";
import { SignInLinkButton } from "./sign-in-link-button";

type FailedCardProps = {
  words: FailedWords;
  reason: string | undefined;
  reference: string | undefined;
};

export function FailedCard({ words, reason, reference }: FailedCardProps) {
  const { singleSignOn } = usePublicSettings();
  const copy = words[failedKindOf(reason, singleSignOn)];
  const code = wellFormedReference(reference);
  return (
    <AuthCard title={copy.title} description={copy.line}>
      {code ? (
        <Field label={words.reference} help={words.referenceHelp}>
          {(control) => (
            <Input
              {...control}
              value={code}
              readOnly
              touch
              className="font-mono text-code"
            />
          )}
        </Field>
      ) : null}
      <SignInLinkButton label={copy.action} />
    </AuthCard>
  );
}
// A7's card (A7 §4, §8): the reason's fixed title and line, the reference when well formed, and the one button back to A1.
