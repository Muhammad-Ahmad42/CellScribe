import { fillTemplate, formatClock, formatShortDay } from "@/lib/format";

import type { AskWords } from "../lib/ask-words";
import type { Answer, IssueCitation } from "../schemas/question";
import type { QuestionEntry } from "../store/ask-store";
import { AnswerStatus } from "./answer-status";

type AnswerHeadProps = {
  entry: QuestionEntry;
  headingId: string;
  zone: string;
  words: AskWords["answer"];
};

function issueLine(answer: Answer | null, words: AskWords["answer"]) {
  const cited = answer?.citations.find(
    (item): item is IssueCitation =>
      item.kind === "issue" && item.id === answer.issue_id,
  );
  if (!cited) return null;
  return fillTemplate(words.issue, {
    cellName: cited.cell_name,
    kpiName: cited.kpi_name,
    day: formatShortDay(cited.day),
  });
}

export function AnswerHead({ entry, headingId, zone, words }: AnswerHeadProps) {
  const { answer } = entry;
  const asked = fillTemplate(words.asked, {
    time: formatClock(answer?.asked_at ?? entry.askedAt, zone),
    zone,
  });
  const meta = [asked, issueLine(answer, words)].filter(Boolean).join(" · ");
  return (
    <div className="flex flex-col gap-stack-tight">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2
          id={headingId}
          tabIndex={-1}
          className="min-w-0 text-card-heading wrap-anywhere outline-none"
        >
          {entry.text}
        </h2>
        {entry.error ? null : <AnswerStatus answer={answer} words={words} />}
      </div>
      <p className="text-meta text-text-muted tabular-nums">{meta}</p>
    </div>
  );
}
// The answer card's head (D11 §4): the question as its heading, its status at the end, and when it was asked and about what.
