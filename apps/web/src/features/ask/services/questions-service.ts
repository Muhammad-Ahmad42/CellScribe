import type {
  Answer,
  QuestionAccepted,
  QuestionCreate,
} from "../schemas/question";

export interface AskOptions {
  idempotencyKey: string;
}

export interface QuestionsService {
  askQuestion(
    workspaceId: string,
    body: QuestionCreate,
    options: AskOptions,
  ): Promise<QuestionAccepted>;
  getAnswer(workspaceId: string, questionId: string): Promise<Answer>;
}
// The questions service (D11 §6): POST /questions answers 202 with the running answer, GET /questions/{id} reads it as it moves on.
