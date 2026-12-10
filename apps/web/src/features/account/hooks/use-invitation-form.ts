"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import { zodResolver } from "@/lib/forms";

import {
  EMPTY_INVITATION,
  type InvitationField,
  type InvitationValues,
  invitationSchema,
} from "../lib/invitation-checks";
import type { PasswordProblem } from "../lib/problem-types";

type InvitationFormOptions = {
  email: string;
  savedProblem: PasswordProblem | null;
  onCreate(values: InvitationValues): Promise<unknown>;
};

const asProblem = (
  message: string | undefined,
): "missing" | "rules" | undefined =>
  message === "missing" || message === "rules" ? message : undefined;

export function useInvitationForm({
  email,
  savedProblem,
  onCreate,
}: InvitationFormOptions) {
  const schema = useMemo(() => invitationSchema(email), [email]);
  const form = useForm<InvitationValues>({
    resolver: zodResolver(schema),
    defaultValues: EMPTY_INVITATION,
    reValidateMode: "onSubmit",
  });
  const { register, clearErrors, setFocus, control } = form;
  const typed = useWatch({ control, name: "password" });
  const [sent, setSent] = useState<string | null>(null);
  const { errors, submitCount } = form.formState;
  useEffect(() => {
    if (savedProblem) setFocus("password");
  }, [savedProblem, setFocus]);
  const field = (name: InvitationField) =>
    register(name, { onChange: () => clearErrors(name) });
  const submit = (event: FormEvent<HTMLFormElement>) =>
    form.handleSubmit((values) => {
      setSent(values.password);
      return onCreate({ name: values.name.trim(), password: values.password });
    })(event);
  return {
    name: field("name"),
    password: field("password"),
    problems: {
      name: asProblem(errors.name?.message),
      password: asProblem(errors.password?.message),
    },
    refused: typed === sent,
    typed: typed ?? "",
    submitted: submitCount > 0,
    submit,
  };
}
// A2's form in React Hook Form over the lib/zod checks: messages on submit, the rules live as you type, nothing typed lost.
