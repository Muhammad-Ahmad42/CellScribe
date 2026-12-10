import type { CoverNote } from "../schemas/compliance-pack-schema";

type ComplianceNoteTextProps = { body: CoverNote["body"] };

export function ComplianceNoteText({ body }: ComplianceNoteTextProps) {
  const text = body
    .map((segment) => {
      if ("text" in segment) return segment.text;
      return segment.figure.check === "held" ? "" : segment.figure.text;
    })
    .join("");
  return (
    <p className="text-prose whitespace-pre-line wide:max-w-running-text">
      {text}
    </p>
  );
}
// The cover note's text (G3 §4): its runs joined, a figure held back by the number check never shown.
