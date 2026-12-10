import type { ReactNode } from "react";

import { TableCell } from "@/components/ui/table-cell";

type SsoMappingCellProps = {
  label: string;
  htmlFor: string;
  error?: string;
  errorId: string;
  children: ReactNode;
};

export function SsoMappingCell(props: SsoMappingCellProps) {
  const { label, htmlFor, error, errorId, children } = props;
  return (
    <TableCell className="align-top max-tablet:block max-tablet:h-auto max-tablet:border-b-0 max-tablet:px-0 max-tablet:py-2 tablet:py-1">
      <div className="flex flex-col gap-field">
        <label
          htmlFor={htmlFor}
          className="text-label text-text-muted tablet:sr-only"
        >
          {label}
        </label>
        {children}
      </div>
      {error ? (
        <span
          id={errorId}
          className="mt-1 block text-meta whitespace-normal text-critical"
        >
          {error}
        </span>
      ) : null}
    </TableCell>
  );
}
// One cell of J5's mapping table (J5 §4, §10): its control, its message under it, and its label shown only on a phone card.
