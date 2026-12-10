"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import { AuthCard } from "@/components/layout/auth-card";
import { Banner } from "@/components/ui/banner";
import { circleAlertGlyph } from "@/components/ui/icons";

import { useHeadingFocus } from "../hooks/use-heading-focus";
import { useReset } from "../hooks/use-reset";
import type { PasswordWords } from "../lib/password-words";
import type { ResetWords } from "../lib/reset-words";
import { AuthSkeleton } from "./auth-skeleton";
import { ResetExpired } from "./reset-expired";
import { ResetForm } from "./reset-form";

type ResetCardProps = {
  token: string;
  words: ResetWords;
  password: PasswordWords;
  access: PartErrorWords;
};

export function ResetCard({ token, words, password, access }: ResetCardProps) {
  const c = useReset(token);
  const { view } = c;
  const ref = useHeadingFocus(view.kind, view.kind !== "loading");
  return (
    <div ref={ref} className="contents">
      {view.kind === "loading" ? (
        <AuthSkeleton label={words.checking} fields={3} />
      ) : view.kind === "expired" ? (
        <ResetExpired words={words} />
      ) : view.kind === "error" ? (
        <PartError
          heading
          className="w-full max-w-sign-in-card"
          title={words.unavailable}
          error={view.error}
          access={access}
          onRetry={() => void c.retry()}
        />
      ) : (
        <AuthCard
          title={words.title}
          description={words.line}
          banner={
            c.banner ? (
              <Banner tone="critical" icon={circleAlertGlyph} role="alert">
                {words.failed}
              </Banner>
            ) : null
          }
        >
          <ResetForm
            email={view.email}
            words={words}
            password={password}
            busy={c.saving}
            savedProblem={c.passwordProblem}
            onSave={c.save}
          />
        </AuthCard>
      )}
    </div>
  );
}
// A5's card (A5 §4, §8): the loading form, the expired state, the link-check error with Retry, or the new-password form.
