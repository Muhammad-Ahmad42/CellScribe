import type { ReactNode } from "react";

type StartFieldsetProps = {
  legend: string;
  field: string;
  children: ReactNode;
};

export function StartFieldset({ legend, field, children }: StartFieldsetProps) {
  return (
    <fieldset
      data-field={field}
      className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0"
    >
      <legend className="mb-2 p-0 text-label tracking-label text-text">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}
// One of E2's groups (E2 §4, §12): a fieldset with its legend in the label style and its controls 8 apart.
