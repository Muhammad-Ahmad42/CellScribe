"use client";

import { type FormEvent, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";

import { zodResolver } from "@/lib/forms";

import {
  EMPTY_SIGN_IN,
  type FieldProblem,
  type SignInField,
  signInSchema,
  type SignInValues,
} from "../lib/sign-in-checks";
import type { SignInControls } from "./use-sign-in";

type FormControls = Pick<SignInControls, "status" | "signIn">;

function focused(): HTMLElement | null {
  const active = document.activeElement;
  return active instanceof HTMLElement ? active : null;
}

const asProblem = (message: string | undefined): FieldProblem | undefined =>
  message === "missing" || message === "malformed" ? message : undefined;

export function useSignInForm({ status, signIn }: FormControls) {
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: EMPTY_SIGN_IN,
    reValidateMode: "onSubmit",
  });
  const { register, clearErrors, setFocus, setValue, getValues } = form;
  const { errors } = form.formState;
  const before = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (status === "wrong_credentials") setFocus("password");
    if (status === "unavailable") before.current?.focus();
  }, [status, setFocus]);
  const field = (name: SignInField) =>
    register(name, { onChange: () => clearErrors(name) });
  const send = async (values: SignInValues) => {
    before.current = focused();
    const answer = await signIn({ ...values, email: values.email.trim() });
    if (answer === "wrong_credentials") setValue("password", "");
  };
  const submit = (event: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(send)(event);
  return {
    email: field("email"),
    password: field("password"),
    problems: {
      email: asProblem(errors.email?.message),
      password: asProblem(errors.password?.message),
    },
    typedEmail: () => getValues("email"),
    submit,
  };
}
// A1's form in React Hook Form over the lib/zod checks: messages on submit, focus on the first, cleared on edit, the password cleared.
