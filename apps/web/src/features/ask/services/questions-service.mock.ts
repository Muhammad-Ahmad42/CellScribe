import { now } from "@/lib/clock";
import { runMock } from "@/lib/mock";
import { createMockIdempotency } from "@/lib/mock/mock-idempotency";
import { scenarioFor } from "@/lib/mock/controls";
import { NORTH } from "@/lib/session/mocks/mock-directory";

import { askProblems } from "../mocks/ask-problems";
import { ASK_SOURCE, askVariant, failAsk } from "../mocks/ask-source";
import type { QuestionVariant } from "../mocks/ask-variants";
import {
  answerFactsOnly,
  answerFailed,
  answerHeldNoModel,
  answerManyNotes,
  answerNoNote,
  answerNoteSent,
  answerNotEnoughData,
  answerPartial,
  answerStale,
} from "../mocks/question-forms.fixtures";
import {
  SLOW_STEP_MS,
  STEP_MS,
  startWalk,
  walkedAnswer,
} from "../mocks/question-walk";
import { answerIssueNr0412 } from "../mocks/questions.fixtures";
import type { Answer, QuestionAccepted } from "../schemas/question";
import type { QuestionsService } from "./questions-service";

const RUNNING_STOP = 2;

const BY_VARIANT: Partial<Record<QuestionVariant, Answer>> = {
  answerNotEnoughData,
  answerFactsOnly,
  answerHeldNoModel,
  answerFails: answerFailed,
  answerManyNotes,
  answerNoteSent,
  answerNoNote,
};

function finalAnswer(): Answer {
  const scenario = scenarioFor(ASK_SOURCE);
  if (scenario === "partial") return answerPartial;
  if (scenario === "stale") return answerStale;
  return BY_VARIANT[askVariant() ?? "answerRunning"] ?? answerIssueNr0412;
}

const kept = createMockIdempotency<QuestionAccepted>();

function accept(body: { text: string; issue_id: string | null }) {
  const chosen = askVariant();
  if (chosen === "answerUnknownCell") failAsk(askProblems.unknownCell);
  if (chosen === "askBudgetUsed") failAsk(askProblems.budgetUsed);
  const final: Answer = {
    ...structuredClone(finalAnswer()),
    id: crypto.randomUUID(),
    text: body.text,
    issue_id: body.issue_id,
    asked_at: new Date(now()).toISOString(),
  };
  const every = scenarioFor(ASK_SOURCE) === "slow" ? SLOW_STEP_MS : STEP_MS;
  const stop = chosen === "answerRunning" ? RUNNING_STOP : undefined;
  const answer = startWalk(final, every, stop);
  return { answer, job: { id: String(Date.now()) } };
}

export const questionsService: QuestionsService = {
  askQuestion: (workspaceId, body, options) =>
    runMock(ASK_SOURCE, () => {
      if (workspaceId !== NORTH.id) failAsk(askProblems.notFound);
      return kept.run(options.idempotencyKey, body, () => accept(body));
    }),
  getAnswer: (workspaceId, questionId) =>
    runMock(ASK_SOURCE, () => {
      const answer = walkedAnswer(questionId);
      if (workspaceId !== NORTH.id || !answer) failAsk(askProblems.notFound);
      return answer;
    }),
};
// The mock questions service: North's answer in the variant's form, walking its steps on job.progress; 422 and the budget hold on asking.
