import type { PreviewWords } from "../lib/report-preview-words";
import type { ReportSheetNote } from "../schemas/report-sheet-schema";
import { ReportNote } from "./report-note";

type ReportNotesSheetProps = {
  workspaceId: string;
  notes: ReportSheetNote[];
  words: PreviewWords;
  onFigure: (factId: string) => void;
};

export function ReportNotesSheet({
  workspaceId,
  notes,
  words,
  onFigure,
}: ReportNotesSheetProps) {
  return (
    <div>
      {notes.map((note) => (
        <ReportNote
          key={note.issue_id}
          workspaceId={workspaceId}
          note={note}
          words={words}
          onFigure={onFigure}
        />
      ))}
    </div>
  );
}
// The Notes sheet (G2 §4.1): one article per note in place of a table, a hairline between.
