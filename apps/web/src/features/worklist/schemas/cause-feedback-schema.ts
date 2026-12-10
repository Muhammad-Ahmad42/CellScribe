import * as z from "@/lib/zod";

export const NOTE_LIMIT = 500;
export const OTHER_CHOICE = "__other";
export const NOT_SURE_CHOICE = "__not_sure";

export type CauseFormValues = { choice: string; other: string; note: string };

export type CauseProblem = "choice" | "other" | "note";

export const EMPTY_CAUSE_FORM: CauseFormValues = {
  choice: "",
  other: "",
  note: "",
};

function problems(
  values: CauseFormValues,
): [CauseProblem, keyof CauseFormValues][] {
  const found: [CauseProblem, keyof CauseFormValues][] = [];
  if (values.choice === "") found.push(["choice", "choice"]);
  if (values.choice === OTHER_CHOICE && values.other === "") {
    found.push(["other", "other"]);
  }
  if (values.note.length > NOTE_LIMIT) found.push(["note", "note"]);
  return found;
}

export const causeFormSchema = z
  .object({ choice: z.string(), other: z.string(), note: z.string() })
  .check(
    z.superRefine((values, context) => {
      for (const [message, field] of problems(values)) {
        context.issues.push({
          code: "custom",
          message,
          path: [field],
          input: values[field],
        });
      }
    }),
  );
// O8's reject form rules (O8 §8): a right cause or "Not sure yet", a cause from the list if "Another cause", a note of 500 characters.
