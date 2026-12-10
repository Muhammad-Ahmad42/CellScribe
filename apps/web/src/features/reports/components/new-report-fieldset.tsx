import type { ReactNode } from "react";

import { FieldMessage } from "./field-message";

type NewReportFieldsetProps = {
  legend: string;
  field: string;
  error?: string;
  children: ReactNode;
};

export function NewReportFieldset(props: NewReportFieldsetProps) {
  const { legend, field, error, children } = props;
  return (
    <fieldset
      data-field={field}
      className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
    >
      <legend className="mb-2 p-0 text-label tracking-label text-text">
        {legend}
      </legend>
      {children}
      {error ? <FieldMessage message={error} /> : null}
    </fieldset>
  );
}
// One of O10's groups: a fieldset with its legend in the label style, its controls 8 apart and a message under them.
