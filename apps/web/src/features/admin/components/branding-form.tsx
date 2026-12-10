"use client";

import { useId } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

import type { useBrandingForm } from "../hooks/use-branding-form";
import type { useBrandingSave } from "../hooks/use-branding-save";
import type { useLogoChoice } from "../hooks/use-logo-choice";
import type { useLogoRemove } from "../hooks/use-logo-remove";
import { nameText } from "../lib/branding-failure";
import type { BrandingWords } from "../lib/branding-words";
import type { Branding } from "../schemas/branding-schema";
import { BrandingLogoField } from "./branding-logo-field";

type BrandingFormProps = {
  branding: Branding;
  zone: string;
  editable: boolean;
  words: BrandingWords;
  api: ReturnType<typeof useBrandingForm>;
  save: ReturnType<typeof useBrandingSave>;
  logo: ReturnType<typeof useLogoChoice>;
  remove: ReturnType<typeof useLogoRemove>;
};

export function BrandingForm(props: BrandingFormProps) {
  const { branding, editable, words, api, save, logo, remove } = props;
  const { card } = words;
  const id = useId();
  const error = nameText(api.form.formState.errors.name?.message, words);
  const status = save.busy ? card.saving : logo.status;
  return (
    <Card asChild padding="screen">
      <section aria-labelledby={id}>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => void save.submit(event)}
        >
          <CardHead id={id} title={card.title} />
          <Field label={card.name} help={card.nameHelp} error={error}>
            {(control) => (
              <Input
                {...control}
                {...api.form.register("name")}
                autoComplete="organization"
                readOnly={!editable || save.busy}
              />
            )}
          </Field>
          <BrandingLogoField
            logo={branding.logo}
            chosen={logo.chosen}
            zone={props.zone}
            words={words}
            editable={editable}
            busy={save.busy}
            removing={remove.busy}
            onFiles={(files) => void logo.choose(files)}
            onClear={() => logo.clear(true)}
            onRemove={remove.remove}
          />
          {editable ? (
            <div className="flex flex-wrap items-center gap-3">
              <ActionButton
                type="submit"
                kind="primary"
                allowed={api.dirty}
                reason={card.nothing}
                loading={save.busy}
                className="max-tablet:w-full"
              >
                {card.save}
              </ActionButton>
              <span className="text-meta text-text-muted">
                {card.savedLine}
              </span>
            </div>
          ) : null}
          <VisuallyHidden role="status">{status || null}</VisuallyHidden>
        </form>
      </section>
    </Card>
  );
}
// J20's "On reports" card (J20 §4, §7): the name, the logo field, and Save branding with its status line and one polite status.
