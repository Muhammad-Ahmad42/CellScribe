"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { useProfileForm } from "../hooks/use-profile-form";
import type { useProfileSave } from "../hooks/use-profile-save";
import { problemText } from "../lib/profile-failure";
import type { ProfileWords } from "../lib/profile-words";

type ProfileFormProps = {
  email: string;
  words: ProfileWords;
  api: ReturnType<typeof useProfileForm>;
  save: ReturnType<typeof useProfileSave>;
};

export function ProfileForm({ email, words, api, save }: ProfileFormProps) {
  const text = words.details;
  const locked = save.banner?.locked ?? false;
  const error = problemText(api.form.formState.errors.name?.message, words);
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => void save.submit(event)}
    >
      <Field label={text.name} error={error}>
        {(control) => (
          <Input
            {...control}
            {...api.form.register("name")}
            autoComplete="name"
            readOnly={save.busy || locked}
          />
        )}
      </Field>
      <Field label={text.email} help={text.emailHelp}>
        {(control) => (
          <Input
            {...control}
            type="email"
            value={email}
            autoComplete="username"
            readOnly
          />
        )}
      </Field>
      <Field label={text.language} help={text.languageHelp}>
        {(control) => (
          <Select
            {...control}
            options={[{ value: "en", label: text.english }]}
            value="en"
            disabled
          />
        )}
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          kind="primary"
          loading={save.busy}
          disabled={locked}
          className="max-tablet:w-full"
        >
          {text.save}
        </Button>
        <span className="text-meta text-text-muted">{text.savedLine}</span>
      </div>
      <VisuallyHidden role="status">
        {save.busy ? text.saving : null}
      </VisuallyHidden>
    </form>
  );
}
// J1's details form (J1 §4, §6): the name, the read-only work email, English, and Save changes with its status line.
