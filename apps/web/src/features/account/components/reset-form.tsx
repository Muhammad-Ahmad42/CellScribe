"use client";

import { useId } from "react";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { useHydrated } from "../hooks/use-hydrated";
import { useResetForm } from "../hooks/use-reset-form";
import type { PasswordWords } from "../lib/password-words";
import type { PasswordProblem } from "../lib/problem-types";
import { RESET_RULES, type ResetProblem } from "../lib/reset-checks";
import type { ResetWords } from "../lib/reset-words";
import { BackToSignIn } from "./back-to-sign-in";
import { PasswordInput } from "./password-input";
import { PasswordRuleList } from "./password-rule-list";

type ResetFormProps = {
  email: string;
  words: ResetWords;
  password: PasswordWords;
  busy: boolean;
  savedProblem: PasswordProblem | null;
  onSave(password: string): Promise<unknown>;
};

function messageFor(
  problem: ResetProblem | undefined,
  saved: PasswordProblem | null,
  [words, password]: [ResetWords, PasswordWords],
) {
  if (problem === "missing") return words.passwordMissing;
  if (problem === "rules") return password.rulesUnmet;
  if (saved === "too_common") return password.tooCommon;
  return saved === "too_long" ? password.tooLong : undefined;
}

export function ResetForm(props: ResetFormProps) {
  const { email, words, password, busy, savedProblem } = props;
  const form = useResetForm({ email, savedProblem, onSave: props.onSave });
  const hydrated = useHydrated();
  const rulesId = useId();
  const { problems } = form;
  return (
    <form
      method="post"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => void form.submit(event)}
    >
      <Field label={words.email}>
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
      <PasswordInput
        label={words.password}
        error={messageFor(
          problems.password,
          form.refused ? savedProblem : null,
          [words, password],
        )}
        rulesId={rulesId}
        words={password}
        field={form.password}
        readOnly={busy}
      />
      <PasswordInput
        label={words.confirm}
        error={
          problems.confirm === "missing"
            ? words.confirmMissing
            : problems.confirm
              ? words.mismatch
              : undefined
        }
        rulesId={rulesId}
        words={password}
        field={form.confirm}
        readOnly={busy}
      />
      <PasswordRuleList
        id={rulesId}
        ids={RESET_RULES}
        input={{ ...form.typed, email }}
        words={password}
        submitted={form.submitted}
      />
      <Button
        type="submit"
        kind="primary"
        size="lg"
        touch
        block
        loading={busy}
        disabled={!hydrated}
      >
        {words.save}
      </Button>
      <BackToSignIn label={words.back} />
      <VisuallyHidden role="status">
        {busy ? words.saving : null}
      </VisuallyHidden>
    </form>
  );
}
// A5's form (A5 §4, §8): the address read-only, both passwords with their show buttons, the three rules, and Save and sign in.
