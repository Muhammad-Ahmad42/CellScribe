"use client";

import { fillTemplate } from "@/lib/format";

import type { AccessForm } from "../hooks/use-access-form";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import { AccessSelectField } from "./access-select-field";

type AddMemberFieldsProps = {
  words: WorkspaceAccessWords["form"];
  access: AccessForm;
  organisation: string;
  busy: boolean;
};

export function AddMemberFields(props: AddMemberFieldsProps) {
  const { words, access, organisation, busy } = props;
  const { form, options, people, space } = access;
  const { errors } = form.formState;
  const loading = options.resource.status === "loading";
  const noOne = Boolean(space) && people.resource.status === "empty";
  const shared = { control: form.control, loading };
  const workspace = space?.name ?? "";
  return (
    <div className="flex flex-col gap-4">
      <AccessSelectField
        {...shared}
        name="personId"
        label={words.person}
        placeholder={words.personPlaceholder}
        error={errors.personId?.message}
        help={
          noOne
            ? fillTemplate(words.noOne, { organisation, workspace })
            : undefined
        }
        disabled={busy || !space || noOne}
        options={(people.resource.data ?? []).map((person) => ({
          value: person.id,
          label: person.display_name,
        }))}
      />
      <AccessSelectField
        {...shared}
        name="workspaceId"
        label={words.workspace}
        placeholder={words.workspacePlaceholder}
        error={errors.workspaceId?.message}
        disabled={busy}
        options={(options.resource.data?.workspaces ?? []).map((each) => ({
          value: each.id,
          label: each.name,
        }))}
      />
      <AccessSelectField
        {...shared}
        name="role"
        label={words.role}
        placeholder={words.rolePlaceholder}
        error={errors.role?.message}
        disabled={busy || !space}
        options={(space?.role_options ?? []).map(({ key, label }) => ({
          value: key,
          label,
        }))}
      />
    </div>
  );
}
// I2's three fields (I2 §4): Person from the chosen workspace's candidates, Workspace, and Role from that workspace's options.
