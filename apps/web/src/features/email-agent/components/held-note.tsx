import type { ReactNode } from "react";

type HeldNoteProps = { title: string; line: string; children?: ReactNode };

export function HeldNote({ title, line, children }: HeldNoteProps) {
  return (
    <div className="flex flex-col items-start gap-1">
      <span className="font-semibold">{title}</span>
      <span className="text-meta text-text-muted">{line}</span>
      {children}
    </div>
  );
}
// A title over a Mist line inside the panel (F7 §8): nothing chosen, an email not found, or an email no longer held, with its link.
