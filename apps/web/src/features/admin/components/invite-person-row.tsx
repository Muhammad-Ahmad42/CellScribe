"use client";

import { Controller, useFormState, useWatch } from "react-hook-form";
import type { UseFormReturn } from "react-hook-form";

import { fillTemplate } from "@/lib/format";

import { nameOfPerson } from "../lib/invite-rows";
import { problemText } from "../lib/invite-text";
import type { InviteWords } from "../lib/invite-words";
import type { MembershipOptions } from "../schemas/invitation-schema";
import type { InviteValues } from "../schemas/invite-people-schema";
import { InviteEmailField } from "./invite-email-field";
import { InviteRoleField } from "./invite-role-field";
import { InviteWorkspacesField } from "./invite-workspaces-field";

type InvitePersonRowProps = {
  index: number;
  form: UseFormReturn<InviteValues>;
  words: InviteWords;
  options: MembershipOptions | null;
  loading: boolean;
  busy: boolean;
  removable: boolean;
  onRemove: (index: number) => void;
};

export function InvitePersonRow(props: InvitePersonRowProps) {
  const { index, form, words, options, loading, busy, removable } = props;
  const { control } = form;
  const row = useFormState({ control }).errors.people?.[index];
  const email = useWatch({ control, name: `people.${index}.email` }) ?? "";
  const said = (text: string | undefined) =>
    text ? problemText(words, text) : undefined;
  const removeName = nameOfPerson(
    email,
    index,
    words.remove,
    words.removePerson,
  );
  return (
    <fieldset className="flex flex-col gap-3 py-3 not-first:border-t not-first:border-border">
      <legend className="sr-only">
        {fillTemplate(words.person, { n: index + 1 })}
      </legend>
      <InviteEmailField
        {...{ index, form, words, busy }}
        error={said(row?.email?.message)}
        removeName={removable ? removeName : null}
        onRemove={() => props.onRemove(index)}
      />
      <div className="flex flex-col gap-3 tablet:flex-row">
        <InviteRoleField
          {...{ index, form, words, options, loading, busy }}
          error={said(row?.role?.message)}
        />
        <div className="flex-1">
          <Controller
            control={control}
            name={`people.${index}.workspaceIds`}
            render={({ field }) => (
              <InviteWorkspacesField
                label={words.workspaces}
                options={options}
                loading={loading}
                chosen={field.value}
                disabled={busy}
                error={said(row?.workspaceIds?.message)}
                onChange={field.onChange}
              />
            )}
          />
        </div>
      </div>
    </fieldset>
  );
}
// One person of O12 (O12 §4): a fieldset named "Person {n}" with the work email, the role and the workspaces.
