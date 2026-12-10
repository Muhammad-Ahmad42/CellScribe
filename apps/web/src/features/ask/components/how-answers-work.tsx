import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { RuleRow } from "@/components/ui/rule-row";

import type { AskWords } from "../lib/ask-words";

export function HowAnswersWork({ words }: { words: AskWords["how"] }) {
  const rows = [
    [words.figures, words.figuresLine],
    [words.sentences, words.sentencesLine],
    [words.numbers, words.numbersLine],
    [words.missing, words.missingLine],
    [words.answers, words.answersLine],
  ] as const;
  return (
    <Card asChild padding="side" className="flex flex-col gap-card-tight">
      <section aria-labelledby="ask-how-title">
        <CardHead id="ask-how-title" title={words.title} />
        <dl className="m-0">
          {rows.map(([item, line]) => (
            <RuleRow key={item} described item={item} approver={line} />
          ))}
        </dl>
      </section>
    </Card>
  );
}
// D11's side card before the first question (D11 §4, §8): "How answers work", five rows on figures, sentences, checks and gaps.
