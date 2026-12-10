import {
  type CauseFormValues,
  NOT_SURE_CHOICE,
  OTHER_CHOICE,
} from "../schemas/cause-feedback-schema";
import type { CauseLabelRequest } from "./worklist-types";

export function rejectBody(
  causeCode: string,
  values: CauseFormValues,
): CauseLabelRequest {
  const note = values.note.trim() ? { note: values.note } : {};
  if (values.choice === NOT_SURE_CHOICE) {
    return { cause_code: causeCode, verdict: "not_sure", ...note };
  }
  const right = values.choice === OTHER_CHOICE ? values.other : values.choice;
  return {
    cause_code: causeCode,
    verdict: "rejected",
    right_cause_code: right,
    ...note,
  };
}

export const acceptBody = (causeCode: string): CauseLabelRequest => ({
  cause_code: causeCode,
  verdict: "accepted",
});
// O8's request bodies (O8 §6): accept, reject with the right cause and a note, or "Not sure yet" with no right cause.
