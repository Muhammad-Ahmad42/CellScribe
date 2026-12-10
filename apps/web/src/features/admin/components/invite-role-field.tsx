"use client";

import { Controller, type UseFormReturn, useWatch } from "react-hook-form";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";

import { rolesFor } from "../lib/invite-rows";
import type { InviteWords } from "../lib/invite-words";
import type { MembershipOptions } from "../schemas/invitation-schema";
import type { InviteValues } from "../schemas/invite-people-schema";

type InviteRoleFieldProps = {
  index: number;
  form: UseFormReturn<InviteValues>;
  words: InviteWords;
  options: MembershipOptions | null;
  loading: boolean;
  busy: boolean;
  error?: string;
};

export function InviteRoleField(props: InviteRoleFieldProps) {
  const { index, form, words, options, loading, busy, error } = props;
  const { control } = form;
  const chosen = useWatch({ control, name: `people.${index}.workspaceIds` });
  return (
    <Field label={words.role} error={error} className="flex-1">
      {(props) =>
        loading ? (
          <Skeleton className="h-skeleton-block" />
        ) : (
          <Controller
            control={control}
            name={`people.${index}.role`}
            render={({ field }) => (
              <Select
                {...props}
                className="pointer-coarse:h-control-touch"
                value={field.value}
                onValueChange={field.onChange}
                disabled={busy}
                placeholder={words.rolePlaceholder}
                options={rolesFor(options, chosen ?? [], field.value)}
              />
            )}
          />
        )
      }
    </Field>
  );
}
// O12's "Role" (O12 §4): the roles every chosen workspace offers, in the API's order, or a block in skeleton while they load.
