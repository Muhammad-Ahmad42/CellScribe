import type { ReactNode } from "react";

interface FactRowProps {
  term: string;
  children: ReactNode;
}

export function FactRow({ term, children }: FactRowProps) {
  return (
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      <dt className="text-label tracking-label text-text-muted">{term}</dt>
      <dd className="m-0 text-body text-text">{children}</dd>
    </div>
  );
}
// One fact on the data page: its term, then its value, in a description list.
