"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { SegmentedControl } from "@/components/ui/segmented-control";

import { errorOf, type FieldsProps } from "./new-report-fields";
import { FieldMessage } from "./field-message";
import { NewReportFieldset } from "./new-report-fieldset";

export function FormatsFields(props: FieldsProps) {
  const { values, errors, busy, words, set } = props;
  const text = words.formats;
  const error = errorOf(errors, "excel");
  return (
    <NewReportFieldset legend={text.legend} field="formats">
      <Checkbox
        label={text.excel}
        checked={values.excel}
        aria-invalid={error ? true : undefined}
        onChange={(event) => !busy && set("excel", event.target.checked)}
      />
      <Checkbox
        label={text.pdf}
        checked={values.pdf}
        aria-invalid={error ? true : undefined}
        onChange={(event) => !busy && set("pdf", event.target.checked)}
      />
      {values.pdf ? (
        <div className="flex flex-col gap-1">
          <span className="text-label text-text">{text.look}</span>
          <SegmentedControl
            aria-label={text.look}
            value={values.pdfTheme}
            onChange={(theme) =>
              !busy && set("pdfTheme", theme === "dark" ? "dark" : "light")
            }
            options={[
              { value: "light", label: text.light },
              { value: "dark", label: text.dark },
            ]}
          />
        </div>
      ) : null}
      {error ? <FieldMessage message={error} /> : null}
    </NewReportFieldset>
  );
}
// O10's Formats (O10 §4): Excel and PDF, with "PDF look" as a SegmentedControl once PDF is chosen; shown only when a list is.
