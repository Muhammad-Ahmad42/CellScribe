"use client";

import { useId } from "react";

import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { pluralTemplate } from "@/lib/format";

import type { StartWords } from "../lib/start-words";
import { namesOf } from "../schemas/start-analysis-schema";

type CellNamesFieldProps = {
  value: string;
  error?: string;
  busy: boolean;
  words: StartWords["cells"];
  onChange: (value: string) => void;
};

export function CellNamesField({
  value,
  error,
  busy,
  words,
  onChange,
}: CellNamesFieldProps) {
  const countId = useId();
  const count = namesOf(value).length;
  return (
    <Field
      data-field="cellNames"
      label={words.names}
      help={words.namesHelp}
      error={error}
    >
      {(control) => (
        <>
          <Textarea
            {...control}
            aria-describedby={[control["aria-describedby"], countId]
              .filter(Boolean)
              .join(" ")}
            value={value}
            placeholder={words.namesPlaceholder}
            readOnly={busy}
            onChange={(event) => onChange(event.target.value)}
          />
          <span id={countId} className="text-meta text-text-muted tabular-nums">
            {pluralTemplate(words.namesCount, count)}
          </span>
        </>
      )}
    </Field>
  );
}
// E2's "Cell names" (E2 §4, §12): the typed or pasted names, their help, and a count tied to the field that is not a live region.
