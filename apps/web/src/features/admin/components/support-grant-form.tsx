"use client";

import { type FormEvent, useEffect, useId, useRef } from "react";

import { FreshCheckBanner } from "@/components/feedback/fresh-check-banner";
import { Button } from "@/components/ui/button";

import { useGrantForm } from "../hooks/use-grant-form";
import type { JobResult } from "../hooks/use-support-writes";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { GrantValues } from "../schemas/support-grant-form-schema";
import type { SupportPerson } from "../schemas/support-grants-schema";
import { SupportGrantFields } from "./support-grant-fields";

type SupportGrantFormProps = {
  people: SupportPerson[];
  words: ServiceHealthWords;
  busy: boolean;
  onGrant: (values: GrantValues) => Promise<JobResult>;
  onCancel: () => void;
};

export function SupportGrantForm(props: SupportGrantFormProps) {
  const { people, words, busy, onGrant, onCancel } = props;
  const { form } = words;
  const nameId = useId();
  const frame = useRef<HTMLFormElement>(null);
  const { methods, mfa, setMfa, verify, dropDraft } = useGrantForm(form);
  useEffect(() => {
    frame.current?.querySelector<HTMLElement>("button, textarea")?.focus();
  }, []);
  const valid = async (values: GrantValues) => {
    setMfa(false);
    const result = await onGrant(values);
    if (result.ok) dropDraft();
    else if (result.failure.next === "mfa") setMfa(true);
  };
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    const target = event.currentTarget;
    const invalid = () =>
      requestAnimationFrame(() =>
        target.querySelector<HTMLElement>("[aria-invalid='true']")?.focus(),
      );
    void methods.handleSubmit(valid, invalid)(event);
  };
  const cancel = () => {
    dropDraft();
    onCancel();
  };
  return (
    <form
      ref={frame}
      aria-labelledby={nameId}
      noValidate
      onSubmit={onSubmit}
      className="flex flex-col gap-4"
    >
      <h3 id={nameId} className="sr-only">
        {form.name}
      </h3>
      <SupportGrantFields methods={methods} people={people} form={form} />
      {mfa ? <FreshCheckBanner words={form} onVerify={verify} /> : null}
      <div className="flex flex-wrap gap-2 border-t border-border pt-card-loose max-tablet:*:w-full">
        <Button type="submit" kind="primary" loading={busy} disabled={busy}>
          {form.submit}
        </Button>
        <Button kind="tertiary" onClick={cancel}>
          {form.cancel}
        </Button>
      </div>
    </form>
  );
}
// J21's grant form, inline (J21 §4.2): its fields, the fresh-check banner when the API asks, and grant or cancel.
