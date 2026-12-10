"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { Card } from "@/components/ui/card";

import type { CurrentAnswer } from "../hooks/use-current-answer";
import { ANSWER_HEADING } from "../lib/ask-ids";
import type { AskWords } from "../lib/ask-words";
import type { IssueCitation } from "../schemas/question";
import type { QuestionEntry } from "../store/ask-store";
import { AnswerBanners } from "./answer-banners";
import { AnswerCitations } from "./answer-citations";
import { AnswerError } from "./answer-error";
import { AnswerHead } from "./answer-head";
import { AnswerMeta } from "./answer-meta";
import { AnswerNoteRow } from "./answer-note-row";
import { AnswerText } from "./answer-text";

type AnswerCardProps = {
  workspaceId: string;
  entry: QuestionEntry;
  current: CurrentAnswer;
  zone: string;
  words: AskWords;
  access: AccessWords;
  onFigure: (factId: string) => void;
  onRetry: () => void;
  onAdd: (citation: IssueCitation) => void;
};

export function AnswerCard(props: AnswerCardProps) {
  const { workspaceId, entry, current, zone, words, onFigure } = props;
  const { answer } = current;
  const failed = Boolean(entry.error) || answer?.status === "failed";
  const basis = answer?.confidence?.basis;
  return (
    <Card
      asChild
      tone="accent"
      padding="screen"
      className="flex flex-col gap-3"
    >
      <article aria-labelledby={ANSWER_HEADING} aria-busy={current.running}>
        <AnswerHead
          {...{ entry, zone }}
          headingId={ANSWER_HEADING}
          words={words.answer}
        />
        {failed ? (
          <AnswerError {...props} words={words.answer} />
        ) : !answer || (current.running && answer.segments.length === 0) ? (
          <p className="text-secondary text-text-muted">
            {words.answer.lookingUp}
          </p>
        ) : (
          <>
            {basis ? (
              <p className="text-meta text-text-muted">{basis}</p>
            ) : null}
            <AnswerBanners answer={answer} zone={zone} words={words.answer} />
            <AnswerText
              answer={answer}
              zone={zone}
              words={words.answer}
              onFigure={onFigure}
            />
            <AnswerMeta answer={answer} words={words.answer} />
            <AnswerCitations
              workspaceId={workspaceId}
              citations={answer.citations}
              words={words.answer}
            />
            {current.running ? null : (
              <AnswerNoteRow {...props} words={words.note} />
            )}
          </>
        )}
      </article>
    </Card>
  );
}
// D11's answer card (D11 §4, §8): the question and its status, then the checked text, its marks, sources and "Add to note".
