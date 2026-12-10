import { Banner } from "@/components/ui/banner";
import { circleXGlyph, triangleAlertGlyph } from "@/components/ui/icons";

import type { NoteProblem } from "../hooks/use-cover-note-editor";
import type { ComplianceWords } from "../lib/compliance-words";

type ComplianceNoteProblemProps = {
  problem: NoteProblem;
  words: ComplianceWords;
};

export function ComplianceNoteProblem({
  problem,
  words,
}: ComplianceNoteProblemProps) {
  const { note } = words;
  if (problem?.kind === "changed") {
    return (
      <Banner tone="warning" icon={triangleAlertGlyph} role="alert">
        <strong className="font-semibold">{note.changedLead}</strong>{" "}
        {note.changedKept}
      </Banner>
    );
  }
  if (problem?.kind !== "failed") return null;
  return (
    <Banner tone="critical" icon={circleXGlyph} role="alert">
      <strong className="font-semibold">{note.failed}</strong> {problem.line}
    </Banner>
  );
}
// The banner of a refused cover note save (G3 §7): the note changed since it was opened, or the save failed with its cause line.
