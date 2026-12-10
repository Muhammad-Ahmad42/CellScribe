import type { ReplyWords } from "../lib/reply-words";
import type { Reply } from "../schemas/reply-schema";

type DraftMetaProps = { draft: Reply["draft"]; words: ReplyWords["draft"] };

export function DraftMeta({ draft, words }: DraftMetaProps) {
  return (
    <div className="flex flex-col gap-1 border-b border-border pb-3 text-secondary">
      <span>
        <span className="text-text-muted">{words.subject}</span> {draft.subject}
      </span>
      {draft.attachments.length ? (
        <span>
          <span className="text-text-muted">{words.attached}</span>{" "}
          {draft.attachments.map(({ name }) => name).join(", ")}
        </span>
      ) : null}
    </div>
  );
}
// The draft's subject and attachments (F5 §4.1), labels in Mist; with no attachment its row is left out.
