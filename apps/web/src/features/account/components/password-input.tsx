"use client";

import type { UseFormRegisterReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import type { PasswordWords } from "../lib/password-words";

type PasswordInputProps = {
  label: string;
  error?: string;
  rulesId: string;
  words: Pick<PasswordWords, "show" | "hide">;
  field: UseFormRegisterReturn;
  readOnly: boolean;
};

export function PasswordInput({
  label,
  error,
  rulesId,
  words,
  field,
  readOnly,
}: PasswordInputProps) {
  return (
    <Field label={label} error={error}>
      {(control) => (
        <Input
          {...control}
          {...field}
          aria-describedby={[control["aria-describedby"], rulesId]
            .filter(Boolean)
            .join(" ")}
          autoComplete="new-password"
          touch
          reveal={{ showLabel: words.show, hideLabel: words.hide }}
          readOnly={readOnly}
        />
      )}
    </Field>
  );
}
// A password field of A2 and A5 (A2 §4): show-password button, new-password autocomplete, its rules tied by aria-describedby.
