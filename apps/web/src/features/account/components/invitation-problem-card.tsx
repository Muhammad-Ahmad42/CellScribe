import { AuthCard } from "@/components/layout/auth-card";

import type { InvitationWords } from "../lib/invitation-words";
import type { SettledProblem } from "../store/invitation-store";
import { SignInLinkButton } from "./sign-in-link-button";

type InvitationProblemCardProps = {
  problem: SettledProblem;
  words: InvitationWords;
};

export function InvitationProblemCard({
  problem,
  words,
}: InvitationProblemCardProps) {
  const { title, line } = words[problem];
  return (
    <AuthCard title={title} description={line}>
      {problem === "used" ? (
        <SignInLinkButton label={words.used.action} />
      ) : null}
    </AuthCard>
  );
}
// A2's expired, used and not-valid states (A2 §8): the head carries the title and line; only the used state has a button.
