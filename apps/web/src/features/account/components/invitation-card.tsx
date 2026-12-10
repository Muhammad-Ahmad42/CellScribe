"use client";

import type { PartErrorWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";

import { useHeadingFocus } from "../hooks/use-heading-focus";
import { useInvitation } from "../hooks/use-invitation";
import type { InvitationWords } from "../lib/invitation-words";
import type { PasswordWords } from "../lib/password-words";
import { AuthSkeleton } from "./auth-skeleton";
import { InvitationProblemCard } from "./invitation-problem-card";
import { InvitationReady } from "./invitation-ready";

type InvitationCardProps = {
  token: string;
  words: InvitationWords;
  password: PasswordWords;
  access: PartErrorWords;
};

export function InvitationCard({
  token,
  words,
  password,
  access,
}: InvitationCardProps) {
  const controls = useInvitation(token);
  const { view } = controls;
  const known = view.kind === "ready" && view.preview.account_exists;
  const ref = useHeadingFocus(
    known ? "account exists" : view.kind,
    view.kind !== "loading",
  );
  return (
    <div ref={ref} className="contents">
      {view.kind === "loading" ? (
        <AuthSkeleton label={words.loading} fields={3} />
      ) : view.kind === "problem" ? (
        <InvitationProblemCard problem={view.problem} words={words} />
      ) : view.kind === "error" ? (
        <PartError
          heading
          className="w-full max-w-sign-in-card"
          title={words.unavailable}
          error={view.error}
          access={access}
          onRetry={() => void controls.retry()}
        />
      ) : (
        <InvitationReady
          preview={view.preview}
          viewer={view.viewer}
          controls={controls}
          words={words}
          password={password}
        />
      )}
    </div>
  );
}
// A2's card (A2 §4, §8): the loading form, a problem state, the load error with Retry, or the invitation in its state for this person.
