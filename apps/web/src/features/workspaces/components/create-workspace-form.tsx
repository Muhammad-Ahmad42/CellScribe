"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { useCreateWorkspace } from "../hooks/use-create-workspace";
import { messageFor } from "../lib/workspace-form-lib";
import type { WorkspaceFormWords } from "../lib/workspace-form-words";
import type { WorkspaceField } from "../schemas/create-workspace-schema";
import { MailboxAddressField } from "./mailbox-address-field";
import { TimeZoneField } from "./time-zone-field";

type CreateWorkspaceFormProps = {
  controls: ReturnType<typeof useCreateWorkspace>;
  words: WorkspaceFormWords;
  domain: string;
};

export function CreateWorkspaceForm({
  controls,
  words,
  domain,
}: CreateWorkspaceFormProps) {
  const { api, create } = controls;
  const { errors } = api.form.formState;
  const text = (field: WorkspaceField) =>
    messageFor(field, errors[field]?.message, words);
  const busy = create.busy;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => void create.submit(event)}
    >
      <Field label={words.name} help={words.nameHelp} error={text("name")}>
        {(control) => (
          <Input
            {...control}
            {...api.name}
            placeholder={words.namePlaceholder}
            touch
            readOnly={busy}
          />
        )}
      </Field>
      <Field
        label={words.operator}
        help={words.operatorHelp}
        error={text("operatorName")}
      >
        {(control) => (
          <Input {...control} {...api.operatorName} touch readOnly={busy} />
        )}
      </Field>
      <Field
        label={words.region}
        help={words.regionHelp}
        error={text("region")}
      >
        {(control) => (
          <Input
            {...control}
            {...api.region}
            placeholder={words.regionPlaceholder}
            touch
            readOnly={busy}
          />
        )}
      </Field>
      <TimeZoneField
        label={words.timeZone}
        placeholder={words.timeZonePlaceholder}
        help={words.timeZoneHelp}
        value={api.current.timeZone}
        error={text("timeZone")}
        disabled={busy}
        onChange={api.setTimeZone}
      />
      <MailboxAddressField
        words={words}
        register={api.mailbox}
        localPart={api.current.mailboxLocalPart}
        domain={domain}
        error={text("mailboxLocalPart")}
        disabled={busy}
      />
      <Button type="submit" kind="primary" size="lg" touch block loading={busy}>
        {words.submit}
      </Button>
      <VisuallyHidden role="status">
        {busy ? words.creating : null}
      </VisuallyHidden>
    </form>
  );
}
// B3's form (B3 §4, §8): the five fields with their help lines and Create the workspace; read-only while the request runs.
