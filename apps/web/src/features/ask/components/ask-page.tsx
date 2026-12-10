"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { EmptyState } from "@/components/feedback/empty-state";
import { FailedInPlace } from "@/components/feedback/failed-in-place";
import { PageHeader } from "@/components/layout/page-header";
import { fillTemplate } from "@/lib/format";

import { useAskScreen } from "../hooks/use-ask-screen";
import type { AskWords } from "../lib/ask-words";
import { AnswerCard } from "./answer-card";
import { AskSide } from "./ask-side";
import { EarlierQuestions } from "./earlier-questions";
import { IssueContextChip } from "./issue-context-chip";
import { QuestionForm } from "./question-form";

export type AskPageProps = {
  workspaceId: string;
  words: AskWords;
  access: AccessWords;
};

const focusBox = () =>
  document.querySelector<HTMLTextAreaElement>('textarea[name="text"]')?.focus();

export function AskPage({ workspaceId, words, access }: AskPageProps) {
  const screen = useAskScreen(workspaceId, words);
  const { ask, current, zone, issue } = screen;
  if (ask.denied) {
    return (
      <FailedInPlace
        {...{ workspaceId, access }}
        error={ask.denied}
        page={words.title}
      />
    );
  }
  const entry = ask.current;
  const earlier = (className: string) => (
    <EarlierQuestions
      {...{ zone, words, className }}
      entries={ask.entries}
      currentKey={entry?.key ?? null}
      onShow={screen.showEarlier}
    />
  );
  const chip = issue.label ? (
    <IssueContextChip
      label={issue.label}
      words={words.chip}
      onRemove={() => {
        issue.remove();
        focusBox();
      }}
    />
  ) : null;
  return (
    <>
      <PageHeader
        title={words.title}
        description={fillTemplate(words.line, {
          workspaceName: screen.workspaceName ?? "",
        })}
        metaFigures="proportional"
      />
      <div className="flex flex-wrap items-start gap-page-region">
        <div className="flex min-w-0 grow-2 basis-detail-main flex-col gap-4">
          <QuestionForm
            {...{ chip, busy: ask.busy, paused: ask.paused }}
            words={words.form}
            sending={Boolean(entry?.sending)}
            onAsk={screen.askQuestion}
          />
          {entry ? (
            <AnswerCard
              {...{ workspaceId, entry, current, zone, words, access }}
              onFigure={screen.openFigure}
              onRetry={() => void ask.retry(entry.key)}
              onAdd={(citation) => void screen.addToNote(entry.key, citation)}
            />
          ) : (
            <EmptyState
              title={words.empty.title}
              description={words.empty.line}
            />
          )}
          {earlier("max-desktop:hidden")}
        </div>
        <AskSide screen={screen} words={words} />
        {earlier("w-full desktop:hidden")}
      </div>
      <p aria-live="polite" className="sr-only">
        {screen.heard}
      </p>
    </>
  );
}
// D11 Ask CellScribe (D11 §4): the header, the question card, the answer or the empty card, the side column and earlier questions.
