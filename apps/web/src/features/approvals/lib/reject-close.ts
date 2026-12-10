import { fillWords, type RejectClose } from "@/lib/approvals";
import type { ToastInput } from "@/lib/toasts";

import type { Approval } from "../schemas/approval-schema";
import { capitalObject, objectOf } from "./approval-text";
import type { HomeApprovalWords } from "./approval-words";

type Words = Pick<HomeApprovalWords, "types" | "toasts">;

export function closeToast(
  words: Words,
  item: Approval,
  close: RejectClose,
): ToastInput {
  const { toasts } = words;
  const object = objectOf(words.types, item);
  if (close === "decided") {
    return {
      tone: "status",
      message: fillWords(toasts.alreadyDecided, { object }),
    };
  }
  if (close === "gone") {
    const Object = capitalObject(words.types, item);
    return { tone: "status", message: fillWords(toasts.gone, { Object }) };
  }
  return {
    tone: "alert",
    message: fillWords(toasts.rejectForbidden, { object }),
  };
}
// The toast when a rejection closes O7 in E7 (O7 §8): already decided, gone, or no access to reject.
