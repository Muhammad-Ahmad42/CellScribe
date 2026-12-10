import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { fillTemplate, formatClock } from "@/lib/format";
import { mergeClasses } from "@/lib/styling/variants";

import type { AskWords } from "../lib/ask-words";
import type { QuestionEntry } from "../store/ask-store";

type EarlierQuestionsProps = {
  entries: readonly QuestionEntry[];
  currentKey: string | null;
  zone: string;
  words: AskWords;
  className?: string;
  onShow: (key: string) => void;
};

const SEPARATOR = " · ";

function statusOf(entry: QuestionEntry, words: AskWords["earlier"]) {
  if (entry.error) return words.failed;
  return words[entry.answer?.status ?? "running"];
}

function lineOf(entry: QuestionEntry, zone: string, words: AskWords) {
  const asked = fillTemplate(words.answer.asked, {
    time: formatClock(entry.askedAt, zone),
    zone,
  });
  return `${asked}${SEPARATOR}${statusOf(entry, words.earlier)}`;
}

export function EarlierQuestions(props: EarlierQuestionsProps) {
  const { entries, currentKey, zone, words, className, onShow } = props;
  const earlier = entries.filter((entry) => entry.key !== currentKey);
  if (entries.length < 2 || earlier.length === 0) return null;
  return (
    <Card
      asChild
      padding="side"
      className={mergeClasses("flex flex-col gap-card-tight", className)}
    >
      <section aria-label={words.earlier.title}>
        <CardHead title={words.earlier.title} />
        <ul className="m-0 flex list-none flex-col p-0">
          {earlier.map((entry) => (
            <li
              key={entry.key}
              className="border-t border-border first:border-t-0"
            >
              <button
                type="button"
                className="flex w-full min-w-0 cursor-pointer items-baseline gap-3 border-0 bg-transparent py-rule-row text-start text-secondary text-text hover:text-primary-text focus-visible:focus-ring"
                onClick={() => onShow(entry.key)}
              >
                <span className="min-w-0 grow truncate">{entry.text}</span>
                <span className="shrink-0 text-meta text-text-muted tabular-nums">
                  {lineOf(entry, zone, words)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </Card>
  );
}
// "Earlier in this visit" (D11 §4, §7): the earlier questions newest first, each a button with its time and status word.
