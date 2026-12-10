"use client";

import { useId } from "react";

import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { pluralTemplate } from "@/lib/format";

import { namesOf } from "../schemas/new-report-schema";
import { errorOf, type FieldsProps } from "./new-report-fields";

export function CellNamesField(props: FieldsProps) {
  const { values, errors, busy, words, set } = props;
  const countId = useId();
  const { covers } = words;
  return (
    <Field
      data-field="cellNames"
      label={covers.names}
      help={covers.namesHelp}
      error={errorOf(errors, "cellNames")}
    >
      {(control) => (
        <>
          <Textarea
            {...control}
            aria-describedby={[control["aria-describedby"], countId]
              .filter(Boolean)
              .join(" ")}
            value={values.cellNames}
            placeholder={covers.namesPlaceholder}
            readOnly={busy}
            onChange={(event) => set("cellNames", event.target.value)}
          />
          <span id={countId} className="text-meta text-text-muted tabular-nums">
            {pluralTemplate(
              covers.namesCount,
              namesOf(values.cellNames).length,
            )}
          </span>
        </>
      )}
    </Field>
  );
}
// O10's "Cell names" (O10 §4, §12): the typed or pasted names, their help, and a count tied to the field that is not a live region.
