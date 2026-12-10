"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import { useHydrated } from "../hooks/use-hydrated";
import type { SignInControls } from "../hooks/use-sign-in";
import { useSignInForm } from "../hooks/use-sign-in-form";
import type { FieldProblem } from "../lib/sign-in-checks";
import type { SignInWords } from "../lib/sign-in-words";
import { ForgotPasswordLink } from "./forgot-password-link";

type SignInFormProps = { words: SignInWords; controls: SignInControls };

function emailMessage(problem: FieldProblem | undefined, words: SignInWords) {
  if (!problem) return undefined;
  return problem === "missing" ? words.emailMissing : words.emailMalformed;
}

export function SignInForm({ words, controls }: SignInFormProps) {
  const form = useSignInForm(controls);
  const hydrated = useHydrated();
  const busy = controls.status === "submitting";
  const { problems } = form;
  return (
    <form
      method="post"
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => void form.submit(event)}
    >
      <Field label={words.email} error={emailMessage(problems.email, words)}>
        {(control) => (
          <Input
            {...control}
            {...form.email}
            type="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={words.emailPlaceholder}
            touch
            disabled={busy}
          />
        )}
      </Field>
      <Field
        label={words.password}
        labelEnd={
          <ForgotPasswordLink
            label={words.forgotPassword}
            readEmail={form.typedEmail}
          />
        }
        error={problems.password ? words.passwordMissing : undefined}
      >
        {(control) => (
          <Input
            {...control}
            {...form.password}
            autoComplete="current-password"
            touch
            reveal={{
              showLabel: words.showPassword,
              hideLabel: words.hidePassword,
            }}
            disabled={busy}
          />
        )}
      </Field>
      <Button
        type="submit"
        kind="primary"
        size="lg"
        touch
        block
        loading={busy && controls.via === "password"}
        disabled={!hydrated || (busy && controls.via === "company")}
      >
        {words.submit}
      </Button>
      <VisuallyHidden role="status">
        {busy ? words.signingIn : null}
      </VisuallyHidden>
    </form>
  );
}
// A1's form (A1 §4, §8): both fields and Sign in; posts and waits for hydration, so the fields never reach the URL.
