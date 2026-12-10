import * as z from "@/lib/zod";

export const QUESTION_MAX = 500;

export type QuestionValues = { text: string };

export const questionDraftSchema = z.object({ text: z.string() });

export type QuestionProblem = "empty" | "tooLong" | null;

export function questionProblem(text: string): QuestionProblem {
  if (text.trim().length === 0) return "empty";
  if (text.length > QUESTION_MAX) return "tooLong";
  return null;
}
// D11's question box (D11 §6, Q5): 1 to 500 characters, its draft's shape, and the rule that names an empty or too long question.
