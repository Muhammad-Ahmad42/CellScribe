import type { ReplyWords } from "../lib/reply-words";
import { timedLine } from "../lib/timed-line";
import type { Reply } from "../schemas/reply-schema";
import { MatchPill } from "./match-pill";
import { TimedText } from "./timed-text";

type DraftHeadProps = {
  id: string;
  draft: Reply["draft"];
  words: ReplyWords;
  userId: string | null;
  zone: string;
  editing: boolean;
};

function writtenLine(
  { written_by, written_at }: Reply["draft"],
  words: ReplyWords["draft"],
  userId: string | null,
) {
  if (written_by.kind === "model") {
    return timedLine(words.writtenBy, written_at);
  }
  const you = written_by.user_id !== null && written_by.user_id === userId;
  const name = you ? words.you : written_by.name;
  return timedLine(words.editedBy, written_at, { name });
}

export function DraftHead(props: DraftHeadProps) {
  const { id, draft, words, userId, zone, editing } = props;
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex flex-col">
        <h2 id={id} className="text-card-heading">
          {words.draft.title}
        </h2>
        {editing ? null : (
          <span className="text-meta text-text-muted">
            <TimedText
              line={writtenLine(draft, words.draft, userId)}
              zone={zone}
              name={words.release.timeName}
            />
          </span>
        )}
      </span>
      <MatchPill check={draft.number_check} words={words.draft} />
    </div>
  );
}
// The draft's head (F5 §4.1, §4.3): "Draft reply", who wrote it and when, left out while the editor names its text, and the number check.
