import { useId } from "react";

import type { QuarantineWords } from "../lib/quarantine-words";

type HeldMessageProps = { text: string | null; words: QuarantineWords };

export function HeldMessage({ text, words }: HeldMessageProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <h4 id={headingId} className="text-label tracking-label text-text-muted">
        {words.panel.message}
      </h4>
      {text === null ? (
        <p className="text-secondary text-text-muted">{words.panel.hidden}</p>
      ) : (
        <>
          <pre className="font-sans text-prose wrap-anywhere whitespace-pre-wrap">
            {text}
          </pre>
          <p className="text-meta text-text-muted">{words.panel.messageNote}</p>
        </>
      )}
    </section>
  );
}
// The Message section (F7 §4.2, P66): the masked text as plain text in a pre with its line breaks, or the line that says it is hidden.
