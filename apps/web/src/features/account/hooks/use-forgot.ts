"use client";

import { type FormEvent, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useStore } from "zustand";

import { zodResolver } from "@/lib/forms";
import { useScopedStore } from "@/lib/store";

import {
  EMPTY_FORGOT,
  type ForgotProblem,
  type ForgotValues,
  forgotSchema,
} from "../lib/forgot-checks";
import { dropTypedEmail, typedEmail } from "../lib/typed-email";
import { createForgotStore, FORGOT_KEY } from "../store/forgot-store";

const asProblem = (message: string | undefined): ForgotProblem | undefined =>
  message === "missing" || message === "malformed" ? message : undefined;

export function useForgot() {
  const store = useScopedStore(FORGOT_KEY, createForgotStore);
  const status = useStore(store, (state) => state.status);
  const sentTo = useStore(store, (state) => state.sentTo);
  const [carried] = useState(typedEmail);
  useEffect(dropTypedEmail, []);
  const form = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { ...EMPTY_FORGOT, email: carried ?? "" },
    reValidateMode: "onSubmit",
  });
  const { register, clearErrors } = form;
  const submit = (event: FormEvent<HTMLFormElement>) =>
    form.handleSubmit(({ email }) => store.getState().request(email.trim()))(
      event,
    );
  return {
    status,
    sentTo,
    email: register("email", { onChange: () => clearErrors("email") }),
    problem: asProblem(form.formState.errors.email?.message),
    submit,
  };
}
// A4's form and store (A4 §7, §8): the address carried from A1 in memory, checked on submit, one request, and the sent state.
