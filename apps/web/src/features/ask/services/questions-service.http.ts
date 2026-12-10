import { appError } from "@/lib/errors";
import { http, pathSegment, writeHeaders } from "@/lib/http";

import { answerSchema, questionAcceptedSchema } from "../schemas/question";
import type { QuestionsService } from "./questions-service";

const base = (workspaceId: string) =>
  `/v1/workspaces/${pathSegment(workspaceId)}/questions`;

function broken(what: string): never {
  throw appError("defect", { title: `The ${what} answer broke the contract.` });
}

export const questionsService: QuestionsService = {
  async askQuestion(workspaceId, body, options) {
    const response = await http.post<unknown>(base(workspaceId), body, {
      headers: writeHeaders({ ...options, ifMatch: null }),
    });
    const parsed = questionAcceptedSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("question");
  },
  async getAnswer(workspaceId, questionId) {
    const response = await http.get<unknown>(
      `${base(workspaceId)}/${pathSegment(questionId)}`,
    );
    const parsed = answerSchema.safeParse(response.data);
    return parsed.success ? parsed.data : broken("answer");
  },
};
// The live questions service: POST …/questions with its Idempotency-Key and GET …/questions/{id} through lib/http, parsed with Zod.
