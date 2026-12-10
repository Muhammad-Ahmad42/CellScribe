import * as z from "@/lib/zod";

import { NOTE_LIMIT } from "./reject-reasons";

export type RejectValues = { reasonCode: string; note: string };

export type RejectProblem = "reasonMissing" | "noteMissing" | "noteLong";

export const EMPTY_REJECT: RejectValues = { reasonCode: "", note: "" };

type Push = (problem: RejectProblem, field: keyof RejectValues) => void;

function check(values: RejectValues, push: Push) {
  if (!values.reasonCode) push("reasonMissing", "reasonCode");
  if (values.note.length > NOTE_LIMIT) push("noteLong", "note");
  else if (values.reasonCode === "other" && !values.note.trim()) {
    push("noteMissing", "note");
  }
}

export const rejectDraftSchema = z.object({
  reasonCode: z.string(),
  note: z.string(),
});

export const rejectFormSchema = z
  .object({ reasonCode: z.string(), note: z.string() })
  .check(
    z.superRefine((values, context) =>
      check(values, (problem, field) =>
        context.issues.push({
          code: "custom",
          message: problem,
          path: [field],
          input: values[field],
        }),
      ),
    ),
  );
// O7's form rules (O7 §6, §8; P100): a reason is chosen, "Other" needs a note, and a note stays within 500 characters.
