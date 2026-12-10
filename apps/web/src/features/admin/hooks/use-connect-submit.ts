"use client";

import type { FormEvent } from "react";
import type { UseFormReturn } from "react-hook-form";

import {
  type ConnectValues,
  toConnectRequest,
} from "../schemas/integrations-form-schema";
import type { IntegrationKindOption } from "../schemas/integrations-schema";
import type { ConnectRequest } from "./use-integration-writes";

type Submit = {
  methods: UseFormReturn<ConnectValues>;
  options: readonly IntegrationKindOption[];
  onConnect: (request: ConnectRequest) => Promise<boolean>;
  onClose: () => void;
  onFresh: () => void;
};

export function useConnectSubmit(submit: Submit) {
  const { methods, options, onConnect, onClose, onFresh } = submit;
  const { setError, handleSubmit } = methods;
  const valid = async (values: ConnectValues) => {
    const option = options.find((each) => each.kind === values.kind);
    if (!option) return;
    const onFields = (fields: { name: string; message: string }[]) =>
      fields.forEach(({ name, message }) =>
        setError(name as keyof ConnectValues, { message }),
      );
    const body = toConnectRequest(values, option);
    const kindLabel = option.label;
    const done = await onConnect({ body, kindLabel, onFields, onFresh });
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
// Submits J15's connect form: the checks first, then one request; a refused field is placed under its input.
