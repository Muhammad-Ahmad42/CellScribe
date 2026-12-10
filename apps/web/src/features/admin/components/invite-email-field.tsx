"use client";

import type { UseFormReturn } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { xGlyph } from "@/components/ui/icons";
import { Input } from "@/components/ui/input";

import type { InviteWords } from "../lib/invite-words";
import type { InviteValues } from "../schemas/invite-people-schema";

type InviteEmailFieldProps = {
  index: number;
  form: UseFormReturn<InviteValues>;
  words: InviteWords;
  error?: string;
  busy: boolean;
  removeName: string | null;
  onRemove: () => void;
};

export function InviteEmailField(props: InviteEmailFieldProps) {
  const { index, form, words, error, busy, removeName, onRemove } = props;
  return (
    <Field label={words.email} error={error}>
      {(control) => (
        <div className="flex items-center gap-2">
          <Input
            {...control}
            {...form.register(`people.${index}.email`)}
            type="email"
            autoComplete="off"
            spellCheck={false}
            readOnly={busy}
            className="pointer-coarse:h-control-touch"
            placeholder={words.emailPlaceholder}
          />
          {removeName ? (
            <IconButton
              icon={xGlyph}
              size="sm"
              className="shrink-0"
              label={removeName}
              disabled={busy}
              onClick={onRemove}
            />
          ) : null}
        </div>
      )}
    </Field>
  );
}
// O12's "Work email" (O12 §4): the address, with the small remove button at its end once there are two rows or more.
