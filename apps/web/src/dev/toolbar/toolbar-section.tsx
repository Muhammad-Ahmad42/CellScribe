import type { ReactNode } from "react";

interface ToolbarSectionProps {
  legend: string;
  children: ReactNode;
}

export function ToolbarSection({ legend, children }: ToolbarSectionProps) {
  return (
    <fieldset className="m-0 grid min-w-0 grid-cols-1 gap-3 border-0 p-0 tablet:grid-cols-2">
      <legend className="mb-2 p-0 text-label tracking-label text-text-muted">
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}
// One group of toolbar controls: a legend above a grid of one column on phones and two from the tablet width.
