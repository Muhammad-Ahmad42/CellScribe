import { SourceLink } from "@/components/ui/source-link";
import { fillTemplate } from "@/lib/format";

import { periodText, sourceText } from "../lib/answer-figures";
import type { AskWords } from "../lib/ask-words";
import type { AnswerFact } from "../schemas/question";

type AnswerFactSourcesProps = {
  fact: AnswerFact;
  zone: string;
  words: AskWords["figures"];
  onFigure: (factId: string) => void;
};

export function AnswerFactSources({
  fact,
  zone,
  words,
  onFigure,
}: AnswerFactSourcesProps) {
  const named = fact.sources
    .map((source) => sourceText(source, words))
    .filter((line): line is string => Boolean(line));
  if (named.length === 0) {
    return (
      <span className="text-meta text-text-muted">
        {periodText(fact, zone, words)}
      </span>
    );
  }
  return named.map((line) => (
    <SourceLink
      key={line}
      size="sm"
      aria-haspopup="dialog"
      aria-label={`${line}. ${fillTemplate(words.open, { label: fact.label })}`}
      onClick={() => onFigure(fact.id)}
    >
      {line}
    </SourceLink>
  ));
}
// One fact's sources (D11 §6): a SourceLink per file row that opens O5, or the period a 28-day normal was built over.
