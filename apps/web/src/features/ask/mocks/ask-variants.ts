export const QUESTION_VARIANT_NAMES = [
  "answerRunning",
  "answerNotEnoughData",
  "answerFactsOnly",
  "answerHeldNoModel",
  "answerFails",
  "answerUnknownCell",
  "askBudgetUsed",
  "answerManyNotes",
  "answerNoteSent",
  "answerNoNote",
  "noteAddConflict",
  "noteAddFails",
] as const;

export type QuestionVariant = (typeof QUESTION_VARIANT_NAMES)[number];

export const QUESTION_VARIANTS: readonly string[] = QUESTION_VARIANT_NAMES;
// D11's switcher variants (D11 §6, §8): a running answer, each held or refused answer, the budget hold, and each note to add to.
