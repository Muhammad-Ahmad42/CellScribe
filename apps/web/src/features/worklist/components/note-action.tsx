import { hrefFor } from "@/lib/navigation";

import type { NoteListItem } from "../lib/worklist-types";
import type { RunNotesWords } from "../lib/worklist-words";
import { GatedLink } from "./gated-link";

type NoteActionProps = {
  workspaceId: string;
  note: NoteListItem;
  words: RunNotesWords;
  block?: boolean;
};

export function NoteAction(props: NoteActionProps) {
  const { workspaceId, note, words, block } = props;
  const target = { workspaceId, issueId: note.issue_id };
  return (
    <GatedLink
      workspaceId={workspaceId}
      capability="issues.read"
      href={hrefFor("worklist.issue", target)}
      words={words.shared}
      size="sm"
      block={block}
      kind={note.waiting_for_you ? "secondary" : "tertiary"}
    >
      {note.waiting_for_you ? words.own.review : words.own.open}
    </GatedLink>
  );
}
// A waiting note's action (E6 §4): Review when it waits for you, else Open; both open its issue on D4, with its reason when the role can't.
