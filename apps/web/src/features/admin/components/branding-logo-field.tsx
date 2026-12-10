"use client";

import { useId, useRef } from "react";

import { Button } from "@/components/ui/button";
import { Dropzone } from "@/components/ui/dropzone";
import { uploadGlyph } from "@/components/ui/icons";

import type { ChosenFile } from "../hooks/use-logo-choice";
import { BRANDING_DROP_ID } from "../hooks/use-logo-remove";
import type { BrandingWords } from "../lib/branding-words";
import { LOGO_ACCEPT } from "../lib/logo-checks";
import type { BrandingLogo } from "../schemas/branding-schema";
import { BrandingChosenRow } from "./branding-chosen-row";
import { BrandingLogoRemove } from "./branding-logo-remove";
import { BrandingSavedLogo } from "./branding-saved-logo";

const REPLACE_ID = "branding-logo-replace";

type BrandingLogoFieldProps = {
  logo: BrandingLogo | null;
  chosen: ChosenFile | null;
  zone: string;
  words: BrandingWords;
  editable: boolean;
  busy: boolean;
  removing: boolean;
  onFiles: (files: File[]) => void;
  onClear: () => void;
  onRemove: () => void;
};

const focusChoice = () =>
  requestAnimationFrame(() =>
    document
      .querySelector<HTMLElement>(`#${REPLACE_ID}, #${BRANDING_DROP_ID} button`)
      ?.focus(),
  );

export function BrandingLogoField(props: BrandingLogoFieldProps) {
  const { logo, chosen, words, editable, busy } = props;
  const labelId = useId();
  const input = useRef<HTMLInputElement>(null);
  const clear = () => {
    props.onClear();
    focusChoice();
  };
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex flex-col gap-field"
    >
      <span id={labelId} className="text-label tracking-label text-text">
        {words.card.logo}
      </span>
      {logo ? (
        <BrandingSavedLogo logo={logo} zone={props.zone} words={words} />
      ) : null}
      {logo && editable ? (
        <div className="flex flex-wrap gap-2">
          <Button
            id={REPLACE_ID}
            size="sm"
            disabled={busy}
            className="max-tablet:w-full"
            onClick={() => input.current?.click()}
          >
            {words.card.replace}
          </Button>
          <BrandingLogoRemove
            words={words}
            busy={props.removing}
            onRemove={props.onRemove}
          />
          <input
            ref={input}
            type="file"
            tabIndex={-1}
            aria-hidden="true"
            aria-label={words.drop.input}
            className="sr-only"
            accept={LOGO_ACCEPT}
            onChange={(event) => {
              props.onFiles(Array.from(event.target.files ?? []));
              event.target.value = "";
            }}
          />
        </div>
      ) : null}
      {!logo && editable ? (
        <Dropzone
          id={BRANDING_DROP_ID}
          icon={uploadGlyph}
          prompt={words.drop.prompt}
          buttonLabel={words.drop.choose}
          inputLabel={words.drop.input}
          accept={LOGO_ACCEPT}
          onFiles={props.onFiles}
          className="max-tablet:[&>div]:flex-col"
        >
          <span className="text-meta text-text-muted">{words.drop.note}</span>
        </Dropzone>
      ) : null}
      {chosen ? (
        <BrandingChosenRow
          chosen={chosen}
          words={words}
          disabled={busy}
          onRemove={clear}
        />
      ) : null}
    </div>
  );
}
// J20's Logo field (J20 §4, §7): the saved logo's rows with Replace and Remove, or the Dropzone, then the chosen file's row.
