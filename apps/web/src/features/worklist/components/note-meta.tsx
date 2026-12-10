import type { IssueWords } from "../lib/issue-words";
import type { Note } from "../lib/worklist-types";

export function NoteMeta({ note, words }: { note: Note; words: IssueWords }) {
  const { own } = words;
  const rows = [
    { term: own.dataUsed, value: note.data_used },
    { term: own.notChecked, value: note.not_checked },
  ].filter((row) => row.value.length > 0);
  return (
    <dl className="m-0 flex flex-col gap-card-tight text-secondary">
      {rows.map((row) => (
        <div key={row.term}>
          <dt className="mb-stack-text text-label tracking-label text-text-muted">
            {row.term}
          </dt>
          <dd className="m-0">{row.value.join(" · ")}</dd>
        </div>
      ))}
    </dl>
  );
}
// What the note was written from and what it could not check (07 §10): code's facts, apart from the model's text.
