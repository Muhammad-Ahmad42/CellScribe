import type { ReactNode } from "react";

type FiltersSetProps = { legend: string; name: string; children: ReactNode };

export function FiltersSet({ legend, name, children }: FiltersSetProps) {
  return (
    <fieldset data-filter-field={name} className="flex min-w-0 flex-col gap-2">
      <legend className="mb-2 text-label tracking-label text-text">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}
// One of O15's fieldsets (O15 §12): a legend over its checkboxes, marked with its filter's name so a chip can focus it.
