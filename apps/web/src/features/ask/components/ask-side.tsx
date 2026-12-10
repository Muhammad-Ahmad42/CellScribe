import type { AskScreen } from "../hooks/use-ask-screen";
import type { AskWords } from "../lib/ask-words";
import { AnswerFigures } from "./answer-figures";
import { AnswerSteps } from "./answer-steps";
import { HowAnswersWork } from "./how-answers-work";

type AskSideProps = { screen: AskScreen; words: AskWords };

export function AskSide({ screen, words }: AskSideProps) {
  const { ask, current, zone, openFigure } = screen;
  const answer = current.answer;
  return (
    <aside
      aria-label={ask.current ? words.steps.title : words.how.title}
      className="flex min-w-0 grow basis-detail-side flex-col gap-4 wide:max-w-detail-side-wide"
    >
      {!ask.current ? <HowAnswersWork words={words.how} /> : null}
      {answer && !ask.current?.error && answer.status !== "failed" ? (
        <>
          <AnswerSteps answer={answer} words={words.steps} />
          <AnswerFigures
            facts={current.facts}
            zone={zone}
            words={words.figures}
            onFigure={openFigure}
          />
        </>
      ) : null}
    </aside>
  );
}
// D11's side column (D11 §4): "How answers work" before the first question, then the current answer's Steps and its figures.
