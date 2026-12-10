import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { FigureSourceRow } from "@/components/ui/figure-source-row";

import { figureText } from "../lib/answer-figures";
import type { AskWords } from "../lib/ask-words";
import type { AnswerFact } from "../schemas/question";
import { AnswerFactSources } from "./answer-fact-sources";

type AnswerFiguresProps = {
  facts: readonly AnswerFact[];
  zone: string;
  words: AskWords["figures"];
  onFigure: (factId: string) => void;
};

export function AnswerFigures({ facts, ...rest }: AnswerFiguresProps) {
  if (facts.length === 0) return null;
  return (
    <Card asChild padding="side" className="flex flex-col gap-card-tight">
      <section aria-labelledby="ask-figures-title">
        <CardHead id="ask-figures-title" title={rest.words.title} />
        <div>
          {facts.map((fact) => (
            <FigureSourceRow
              key={fact.id}
              label={fact.label}
              figure={
                figureText(fact, rest.zone) ?? fact.missing_reason?.text ?? ""
              }
              sources={<AnswerFactSources fact={fact} {...rest} />}
            />
          ))}
        </div>
      </section>
    </Card>
  );
}
// D11's "Figures and their sources" (D11 §4; F5): one row per fact from the API, its value and unit, each source row opening O5.
