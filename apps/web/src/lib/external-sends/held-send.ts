import { type AppError, appError } from "@/lib/errors";

import { sendIsHeld } from "./external-sends";

export function heldSend(
  subjectType: string,
  decision: string,
): AppError | null {
  if (decision === "rejected" || !sendIsHeld(subjectType)) return null;
  return appError("permission", {
    title: "External sends are held until they can be confirmed.",
  });
}
// The refusal a store action gives in place of a request while an external send is held: a rejection sends nothing, so it passes.
