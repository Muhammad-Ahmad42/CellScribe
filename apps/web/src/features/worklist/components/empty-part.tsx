import type { ReactNode } from "react";

type EmptyPartProps = { title: string; line: string; children?: ReactNode };

export function EmptyPart({ title, line, children }: EmptyPartProps) {
  return (
    <div className="flex flex-col items-start gap-2 px-card-inline pb-card-block">
      <span className="font-semibold">{title}</span>
      <span className="text-meta text-text-muted">{line}</span>
      {children}
    </div>
  );
}
// A list card with nothing to list (D1, E6 §8; the Cards board's form): its title, line and action on the card itself, no card in it.
