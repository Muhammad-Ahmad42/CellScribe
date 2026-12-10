"use client";

import type { FormEvent } from "react";
import type { UseFormReturn } from "react-hook-form";

import { type KeyValues, toKeyRequest } from "../schemas/api-key-form-schema";
import type { CreateRequest } from "./use-api-key-writes";

type Submit = {
  methods: UseFormReturn<KeyValues>;
  onCreate: (request: CreateRequest) => Promise<boolean>;
  onClose: () => void;
  onFresh: () => void;
};

export function useCreateKeySubmit(submit: Submit) {
  const { methods, onCreate, onClose, onFresh } = submit;
  const { setError, handleSubmit } = methods;
  const valid = async (values: KeyValues) => {
    const onFields = (fields: { name: string; message: string }[]) =>
      fields.forEach(({ name, message }) =>
        setError(name as keyof KeyValues, { message }),
      );
    const body = toKeyRequest(values);
    const done = await onCreate({ body, onFields, onFresh });
    if (done) onClose();
  };
  return (event: FormEvent<HTMLFormElement>) => {
    const target = event.currentTarget;
    const invalid = () =>
      requestAnimationFrame(() =>
        target.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
      );
    void handleSubmit(valid, invalid)(event);
  };
}
// Submits J15's create-key form: the checks first, then one request; a refused field is placed under its input.
