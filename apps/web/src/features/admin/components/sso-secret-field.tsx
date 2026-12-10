"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { SsoForm } from "../hooks/use-sso-form";
import { problemText } from "../lib/sso-text";
import type { SsoWords } from "../lib/sso-words";

type SsoSecretFieldProps = {
  api: SsoForm;
  secretSet: boolean;
  words: SsoWords;
};

export function SsoSecretField({ api, secretSet, words }: SsoSecretFieldProps) {
  const text = words.connection;
  const open = !secretSet || api.replacing;
  const replace = () => {
    api.setReplacing(true);
    requestAnimationFrame(() => api.form.setFocus("client_secret"));
  };
  const error = problemText(
    api.form.formState.errors.client_secret?.message,
    words,
  );
  return (
    <Field
      label={text.secret}
      help={secretSet ? text.secretKept : undefined}
      error={error}
    >
      {(control) =>
        open ? (
          <Input
            {...control}
            {...api.form.register("client_secret")}
            type="password"
            autoComplete="new-password"
            spellCheck={false}
          />
        ) : (
          <div className="flex min-h-control items-center justify-between gap-3 rounded-sm border border-border bg-surface-2 ps-3">
            <output
              id={control.id}
              aria-describedby={control["aria-describedby"]}
            >
              {text.secretSaved}
            </output>
            <Button kind="tertiary" size="sm" onClick={replace}>
              {text.replace}
            </Button>
          </div>
        )
      }
    </Field>
  );
}
// J5's client secret (J5 §6.1, §12): a password field to type it, or "Secret saved" with Replace; a saved secret is never in the page.
