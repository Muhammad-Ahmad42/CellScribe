"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { useOrganisationDetails } from "../hooks/use-organisation-details";
import { messageFor } from "../lib/organisation-form-lib";
import type { OrganisationWords } from "../lib/organisation-words";
import { CountryField } from "./country-field";
import { OrganisationTypeField } from "./organisation-type-field";

type OrganisationDetailsFormProps = {
  controls: ReturnType<typeof useOrganisationDetails>;
  words: OrganisationWords;
  fromSettings: boolean;
};

export function OrganisationDetailsForm({
  controls,
  words,
  fromSettings,
}: OrganisationDetailsFormProps) {
  const { api, save } = controls;
  const { errors } = api.form.formState;
  const text = (name: "name" | "kind" | "country") =>
    messageFor(errors[name]?.message, words);
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => void save.submit(event)}
    >
      <Field label={words.name} error={text("name")}>
        {(control) => (
          <Input
            {...control}
            {...api.name}
            autoComplete="organization"
            touch
            disabled={save.busy}
          />
        )}
      </Field>
      <OrganisationTypeField
        words={words}
        register={api.kind}
        error={text("kind")}
        disabled={save.busy}
      />
      <CountryField
        label={words.country}
        placeholder={words.countryPlaceholder}
        value={api.current.country}
        error={text("country")}
        disabled={save.busy}
        onChange={api.setCountry}
      />
      <Button
        type="submit"
        kind="primary"
        size="lg"
        touch
        block
        loading={save.busy}
      >
        {fromSettings ? words.save : words.submit}
      </Button>
      <VisuallyHidden role="status">
        {save.busy ? words.saving : save.saved ? words.saved : null}
      </VisuallyHidden>
    </form>
  );
}
// B2's form (B2 §4, §8): the name, the type, the country and Save and continue; the busy and saved lines are read by a status region.
