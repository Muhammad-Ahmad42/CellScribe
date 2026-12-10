"use client";

import type { UseFormRegisterReturn } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { useHydrated } from "../hooks/use-hydrated";
import type { ForgotProblem } from "../lib/forgot-checks";
import type { ForgotWords } from "../lib/forgot-words";
import { BackToSignIn } from "./back-to-sign-in";

type ForgotFormProps = {
  words: ForgotWords;
  email: UseFormRegisterReturn;
  problem: ForgotProblem | undefined;
  busy: boolean;
  onSubmit(event: React.FormEvent<HTMLFormElement>): void;
};

export function ForgotForm({
  words,
  email,
  problem,
  busy,
  onSubmit,
}: ForgotFormProps) {
  const hydrated = useHydrated();
  const message =
    problem === "missing"
      ? words.emailMissing
      : problem
        ? words.emailMalformed
        : undefined;
  return (
    <form
      method="post"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={onSubmit}
    >
      <Field label={words.email} error={message}>
        {(control) => (
          <Input
            {...control}
            {...email}
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={words.emailPlaceholder}
            touch
            readOnly={busy}
          />
        )}
      </Field>
      <Button
        type="submit"
        kind="primary"
        size="lg"
        touch
        block
        loading={busy}
        disabled={!hydrated}
      >
        {words.send}
      </Button>
      <BackToSignIn label={words.back} />
      <VisuallyHidden role="status">
        {busy ? words.sending : null}
      </VisuallyHidden>
    </form>
  );
}
// A4's form (A4 §4, §8): the work email, Send the reset link, and Back to sign in; it posts and waits for hydration.
