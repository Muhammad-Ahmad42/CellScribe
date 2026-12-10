import { useId } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";

import { Checkbox } from "@/components/ui/checkbox";
import { Icon } from "@/components/ui/icon";
import { circleAlertGlyph } from "@/components/ui/icons";

import type { OrganisationWords } from "../lib/organisation-words";

type OrganisationTypeFieldProps = {
  words: OrganisationWords;
  register: UseFormRegisterReturn;
  error?: string;
  disabled: boolean;
};

export function OrganisationTypeField({
  words,
  register,
  error,
  disabled,
}: OrganisationTypeFieldProps) {
  const id = useId();
  const kinds = [
    { value: "operator", label: words.operator, help: words.operatorHelp },
    { value: "msp", label: words.msp, help: words.mspHelp },
  ];
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-field border-0 p-0">
      <legend className="mb-field p-0 text-label tracking-label text-text">
        {words.type}
      </legend>
      {kinds.map((kind) => (
        <Checkbox
          key={kind.value}
          type="radio"
          align="start"
          value={kind.value}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            error ? `${id}-${kind.value} ${id}-error` : `${id}-${kind.value}`
          }
          {...register}
          label={
            <span className="flex flex-col">
              <span>{kind.label}</span>
              <span
                id={`${id}-${kind.value}`}
                className="text-meta text-text-muted"
              >
                {kind.help}
              </span>
            </span>
          }
        />
      ))}
      {error ? (
        <span
          id={`${id}-error`}
          className="flex items-start gap-field-error text-meta text-critical"
        >
          <Icon glyph={circleAlertGlyph} />
          {error}
        </span>
      ) : null}
    </fieldset>
  );
}
// B2's type choice (B2 §4, §12): a fieldset of two native radio rows, each with its help line tied by aria-describedby.
