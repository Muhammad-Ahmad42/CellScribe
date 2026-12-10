"use client";

import type { UseFormRegisterReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { mailboxHelp } from "../lib/workspace-form-lib";
import type { WorkspaceFormWords } from "../lib/workspace-form-words";

type MailboxAddressFieldProps = {
  words: WorkspaceFormWords;
  register: UseFormRegisterReturn;
  localPart: string;
  domain: string;
  error?: string;
  disabled: boolean;
};

export function MailboxAddressField({
  words,
  register,
  localPart,
  domain,
  error,
  disabled,
}: MailboxAddressFieldProps) {
  return (
    <Field
      label={words.mailbox}
      help={mailboxHelp(localPart, domain, words)}
      error={error}
      className="[&_span]:wrap-anywhere"
    >
      {(control) => (
        <Input
          {...control}
          {...register}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          placeholder={words.mailboxPlaceholder}
          touch
          readOnly={disabled}
        />
      )}
    </Field>
  );
}
// B3's mailbox field (B3 §4, P47): the part before the @, with the whole address in its help line as it is typed, in lowercase.
