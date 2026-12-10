import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Divider } from "@/components/ui/divider";
import { triangleAlertGlyph } from "@/components/ui/icons";
import { fillTemplate, formatClock } from "@/lib/format";

import type { CurrentAnswer } from "../hooks/use-current-answer";
import type { AskWords } from "../lib/ask-words";
import type { IssueCitation } from "../schemas/question";
import type { QuestionEntry } from "../store/ask-store";
import { AddToNoteButton } from "./add-to-note-button";

type AnswerNoteRowProps = {
  entry: QuestionEntry;
  current: CurrentAnswer;
  zone: string;
  words: AskWords["note"];
  onAdd: (citation: IssueCitation) => void;
};

export function AnswerNoteRow(props: AnswerNoteRowProps) {
  const { entry, current, zone, words, onAdd } = props;
  const retry = () => current.editable[0] && onAdd(current.editable[0]);
  return (
    <>
      {entry.conflict ? (
        <Banner tone="warning" compact icon={triangleAlertGlyph}>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {words.conflict}
            <Button kind="tertiary" size="sm" onClick={retry}>
              {words.tryAgain}
            </Button>
          </span>
        </Banner>
      ) : null}
      <Divider />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <AddToNoteButton
          current={current}
          adding={entry.adding}
          words={words}
          onAdd={onAdd}
        />
        {entry.added ? (
          <span className="text-meta text-text-muted tabular-nums">
            {fillTemplate(words.addedLine, {
              cellName: entry.added.cellName,
              time: `${formatClock(entry.added.at, zone)} ${zone}`,
            })}
          </span>
        ) : null}
      </div>
    </>
  );
}
// The answer's foot (D11 §4, §8): a hairline, "Add to note", the line once added, and the banner when the note changed (412).
