import type { ComplaintWords } from "../lib/complaints-words";
import { timedLine } from "../lib/timed-line";
import type { ComplaintDraft } from "../schemas/complaint-schema";
import { ComplaintCheckPill } from "./complaint-check-pill";
import { TimedText } from "./timed-text";

type ComplaintDraftHeadProps = {
  id: string;
  draft: ComplaintDraft;
  words: ComplaintWords;
  userId: string | null;
  zone: string;
  editing: boolean;
};

function writtenLine(
  { written_by, written_at }: ComplaintDraft,
  words: ComplaintWords["view"]["draft"],
  userId: string | null,
) {
  if (written_by.kind === "model") {
    return timedLine(words.writtenBy, written_at);
  }
  const you = written_by.user_id !== null && written_by.user_id === userId;
  const name = you ? words.you : written_by.name;
  return timedLine(words.editedBy, written_at, { name });
}

export function ComplaintDraftHead(props: ComplaintDraftHeadProps) {
  const { id, draft, words, userId, zone, editing } = props;
  const { view } = words;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex flex-col">
        <h2 id={id} className="text-card-heading">
          {view.draft.title}
        </h2>
        {editing ? null : (
          <span className="text-meta text-text-muted">
            <TimedText
              line={writtenLine(draft, view.draft, userId)}
              zone={zone}
              name={words.reply.release.timeName}
            />
          </span>
        )}
      </span>
      <ComplaintCheckPill draft={draft} words={view.draft} />
    </div>
  );
}
// The draft's head (F8 §4.2): "Draft reply", who wrote it and when, left out while the editor is open, and the number check as a Pill.
