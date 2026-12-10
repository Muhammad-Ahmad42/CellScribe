import {
  circleCheckGlyph,
  clockGlyph,
  statusUnknownGlyph,
} from "@/components/ui/icons";
import { Pill } from "@/components/ui/pill";

import type { PreviewWords } from "../lib/report-preview-words";

type NoteCellState = keyof PreviewWords["cells"]["note"];

type ReportNoteStateProps = {
  state: NoteCellState;
  words: PreviewWords["cells"]["note"];
};

export function ReportNoteState({ state, words }: ReportNoteStateProps) {
  if (state === "approved") {
    return (
      <Pill tone="success" icon={circleCheckGlyph}>
        {words.approved}
      </Pill>
    );
  }
  if (state === "pending_review") {
    return (
      <Pill tone="neutral" icon={clockGlyph}>
        {words.pending_review}
      </Pill>
    );
  }
  if (state === "none_minor") {
    return (
      <span className="text-secondary text-text-muted">{words.none_minor}</span>
    );
  }
  return (
    <Pill tone="outline" icon={statusUnknownGlyph}>
      {words.none_not_enough_data}
    </Pill>
  );
}
// A row's note state (G2 §8; N1): approved, pending review, no note written, or the Mist line for minor issues.
