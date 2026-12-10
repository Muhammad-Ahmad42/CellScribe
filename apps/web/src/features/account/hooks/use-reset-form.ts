"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { zodResolver } from "@/lib/forms";

import {
  EMPTY_RESET,
  type ResetField,
  type ResetProblem,
  type ResetValues,
  resetSchema,
} from "../lib/reset-checks";
import type { PasswordProblem } from "../lib/problem-types";

type ResetFormOptions = {
  email: string;
  savedProblem: PasswordProblem | null;
  onSave(password: string): Promise<unknown>;
};

const TYPED = ["password", "confirm"] as const;

const PROBLEMS: readonly string[] = ["missing", "rules", "mismatch"];

const asProblem = (message: string | undefined) =>
  message && PROBLEMS.includes(message) ? (message as ResetProblem) : undefined;

export function useResetForm({
  email,
  savedProblem,
  onSave,
}: ResetFormOptions) {
  const schema = useMemo(() => resetSchema(email), [email]);
  const form = useForm<ResetValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_RESET,
    reValidateMode: "onSubmit",
  });
  const { register, clearErrors, setFocus, control } = form;
  const [password, confirm] = useWatch({ control, name: TYPED });
  const [sent, setSent] = useState<string | null>(null);
  const { errors, submitCount } = form.formState;
  useEffect(() => {
    if (savedProblem) setFocus("password");
  }, [savedProblem, setFocus]);
  const field = (name: ResetField) =>
    register(name, { onChange: () => clearErrors(name) });
  const submit = (event: FormEvent<HTMLFormElement>) =>
    form.handleSubmit((values) => {
      setSent(values.password);
      return onSave(values.password);
    })(event);
  return {
    password: field("password"),
    confirm: field("confirm"),
    problems: {
      password: asProblem(errors.password?.message),
      confirm: asProblem(errors.confirm?.message),
    },
    refused: password === sent,
    typed: { password: password ?? "", confirm: confirm ?? "" },
    submitted: submitCount > 0,
    submit,
  };
}
// A5's form in React Hook Form over the lib/zod checks: both passwords, the three rules live, messages on submit, nothing lost.
