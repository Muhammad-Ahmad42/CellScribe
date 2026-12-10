"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { useHydrated } from "../hooks/use-hydrated";
import { useInvitationForm } from "../hooks/use-invitation-form";
import { INVITATION_RULES } from "../lib/invitation-checks";
import type { InvitationWords } from "../lib/invitation-words";
import type { PasswordWords } from "../lib/password-words";
import type { PasswordProblem } from "../lib/problem-types";
import { PasswordInput } from "./password-input";
import { PasswordRuleList } from "./password-rule-list";

type InvitationFormProps = {
  email: string;
  words: InvitationWords;
  password: PasswordWords;
  busy: boolean;
  savedProblem: PasswordProblem | null;
  onCreate(values: { name: string; password: string }): Promise<unknown>;
};

function passwordMessage(
  problem: "missing" | "rules" | undefined,
  saved: PasswordProblem | null,
  {
    invitation,
    password,
  }: { invitation: InvitationWords; password: PasswordWords },
) {
  if (problem === "missing") return invitation.passwordMissing;
  if (problem === "rules") return password.rulesUnmet;
  if (saved === "too_common") return password.tooCommon;
  return saved === "too_long" ? password.tooLong : undefined;
}

export function InvitationForm(props: InvitationFormProps) {
  const { email, words, password, busy, savedProblem } = props;
  const form = useInvitationForm({
    email,
    savedProblem,
    onCreate: props.onCreate,
  });
  const hydrated = useHydrated();
  const rulesId = useId();
  const saved = form.refused ? savedProblem : null;
  const message = passwordMessage(form.problems.password, saved, {
    invitation: words,
    password,
  });
  return (
    <form
      method="post"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => void form.submit(event)}
    >
      <Field label={words.email} help={words.emailHelp}>
        {(control) => (
          <Input
            {...control}
            type="email"
            value={email}
            readOnly
            autoComplete="username"
            touch
          />
        )}
      </Field>
      <Field
        label={words.name}
        error={form.problems.name ? words.nameMissing : undefined}
      >
        {(control) => (
          <Input
            {...control}
            {...form.name}
            autoComplete="name"
            touch
            readOnly={busy}
          />
        )}
      </Field>
      <div className="flex flex-col gap-field">
        <PasswordInput
          label={words.password}
          error={message}
          rulesId={rulesId}
          words={password}
          field={form.password}
          readOnly={busy}
        />
        <PasswordRuleList
          id={rulesId}
          ids={INVITATION_RULES}
          input={{ password: form.typed, confirm: "", email }}
          words={password}
          submitted={form.submitted}
        />
      </div>
      <Button
        type="submit"
        kind="primary"
        size="lg"
        touch
        block
        loading={busy}
        disabled={!hydrated}
      >
        {words.create}
      </Button>
      <p className="text-center text-meta text-text-muted">{words.next}</p>
      <VisuallyHidden role="status">
        {busy ? words.creating : null}
      </VisuallyHidden>
    </form>
  );
}
// A2's new-account form (A2 §4, §8): the invited address read-only, a name, a password with its rules, and Create account.
