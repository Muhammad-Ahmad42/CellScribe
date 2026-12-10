"use client";

import { useRetryWait } from "@/components/feedback/use-retry-wait";
import { useWorkspace } from "@/lib/session";

import type { CauseList } from "../components/cause-other-select";
import { listOptions } from "../lib/cause-choices";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import { causeGate } from "../lib/cause-gate";
import type { useCauseFeedback } from "./use-cause-feedback";
import { useCauseList } from "./use-cause-list";

type State = ReturnType<typeof useCauseFeedback>;

export function useCauseView(
  state: State,
  workspaceId: string,
  own: CauseFeedbackWords,
) {
  const { issue, cause, form, save } = state;
  const rejecting = form === "reject";
  const causes = useCauseList(workspaceId, rejecting);
  const zone = useWorkspace(workspaceId)?.time_zone ?? "UTC";
  const error = save.status.kind === "failed" ? save.status.error : null;
  const waiting = useRetryWait(error);
  const reading = state.read.resource;
  const gate =
    issue && cause ? causeGate(issue, cause, form, error, own) : null;
  const options = issue ? listOptions(issue, causes.resource.data, own) : [];
  const list: CauseList =
    causes.resource.status === "error"
      ? { kind: "failed", retry: causes.retry }
      : causes.resource.data
        ? { kind: "ready", options }
        : { kind: "loading" };
  const gone = reading.error?.status === 404;
  return {
    zone,
    rejecting,
    list,
    gate,
    waiting,
    gone,
    sending: save.status.kind === "sending",
    readFailed: reading.status === "error" && !gone,
    readError: reading.error,
  };
}
// O8's derived view (O8 §8): the zone, the cause list as loading, failed or ready, whether saving is allowed, and the read's own failure.
