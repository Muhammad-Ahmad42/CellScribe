import type { ReactNode } from "react";

import { FigureLink } from "@/components/ui/figure-link";
import { Icon } from "@/components/ui/icon";
import { penLineGlyph } from "@/components/ui/icons";

import { factOf, figureName, figureText } from "../lib/answer-figures";
import type { AskWords } from "../lib/ask-words";
import type { Answer } from "../schemas/question";

type AnswerTextProps = {
  answer: Answer;
  zone: string;
  words: AskWords["answer"];
  onFigure: (factId: string) => void;
};

function segmentsOf(props: AnswerTextProps): ReactNode[] {
  const { answer, zone, words, onFigure } = props;
  return answer.segments.map((segment, index) => {
    if ("text" in segment) return segment.text;
    const fact = factOf(segment, answer.facts);
    const figure = fact ? figureText(fact, zone) : null;
    if (!fact || !figure) return null;
    return (
      <FigureLink
        key={`${fact.id}-${index}`}
        variant="note"
        aria-haspopup="dialog"
        aria-label={figureName(fact, figure, words)}
        data-fact={fact.id}
        onClick={() => onFigure(fact.id)}
      >
        {figure}
      </FigureLink>
    );
  });
}

export function AnswerText(props: AnswerTextProps) {
  if (props.answer.segments.length === 0) return null;
  return (
    <div className="flex flex-col gap-stack-tight">
      <span className="inline-flex items-center gap-stack-tight text-label tracking-label text-text-muted">
        <Icon glyph={penLineGlyph} size="sm" />
        {props.words.writtenBy}
      </span>
      <p className="text-prose">{segmentsOf(props)}</p>
    </div>
  );
}
// The answer's text (D11 §4; INV · E): the model's checked words as plain text, each figure drawn from its fact, never from the words.
