import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";
import { Timeline } from "@/components/ui/timeline";
import { TimelineStep } from "@/components/ui/timeline-step";

import { stepDetail, stepTitle } from "../lib/answer-steps-text";
import type { AskWords } from "../lib/ask-words";
import type { Answer } from "../schemas/question";

const LOOK = { done: "done", current: "current", to_do: "waiting" } as const;

export function AnswerSteps({
  answer,
  words,
}: {
  answer: Answer;
  words: AskWords["steps"];
}) {
  return (
    <Card asChild padding="side" className="flex flex-col gap-card-tight">
      <section aria-labelledby="ask-steps-title">
        <CardHead id="ask-steps-title" title={words.title} />
        <Timeline>
          {answer.steps.map((step, index) => {
            const detail = stepDetail(step, answer, words);
            return (
              <TimelineStep
                key={`${step.kind}-${step.tool ?? index}`}
                state={LOOK[step.state]}
                stateLabel={words[step.state]}
                icon={step.state === "to_do" ? null : undefined}
              >
                <span className="block text-text">
                  {stepTitle(step, words)}
                </span>
                {detail ? (
                  <span className="block text-meta text-text-muted tabular-nums">
                    {detail}
                  </span>
                ) : null}
              </TimelineStep>
            );
          })}
        </Timeline>
      </section>
    </Card>
  );
}
// D11's Steps card (D11 §4, §8; INV · D11): the answer's real steps as an ordered Timeline, each with its state as a word.
