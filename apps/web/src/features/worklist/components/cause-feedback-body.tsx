import { PartError } from "@/components/feedback/part-error";

import type { useCauseFeedback } from "../hooks/use-cause-feedback";
import type { useCauseView } from "../hooks/use-cause-view";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import type { StatesWords } from "../lib/worklist-words";
import { CauseCheckForm } from "./cause-check-form";
import { CauseFeedbackBanner } from "./cause-feedback-banner";
import { CauseFeedbackSkeleton } from "./cause-feedback-skeleton";
import { CauseRejectForm } from "./cause-reject-form";

type CauseFeedbackBodyProps = {
  state: ReturnType<typeof useCauseFeedback>;
  view: ReturnType<typeof useCauseView>;
  own: CauseFeedbackWords;
  states: StatesWords;
};

export function CauseFeedbackBody(props: CauseFeedbackBodyProps) {
  const { state, view, own, states } = props;
  const { issue, cause, save } = state;
  if (view.readFailed) {
    return (
      <PartError
        title={own.states.error}
        error={view.readError}
        access={states}
        onRetry={state.read.retry}
      />
    );
  }
  if (view.gone) return null;
  if (!issue || !cause) {
    return <CauseFeedbackSkeleton label={own.states.loading} />;
  }
  return (
    <>
      {view.rejecting ? (
        <CauseRejectForm
          fields={state.fields}
          issue={issue}
          cause={cause}
          own={own}
          zone={view.zone}
          list={view.list}
          busy={view.sending}
        />
      ) : (
        <CauseCheckForm cause={cause} own={own} zone={view.zone} />
      )}
      <CauseFeedbackBanner
        status={save.status}
        superseded={view.gate?.superseded ?? false}
        own={own}
        states={states}
      />
    </>
  );
}
// O8's body (O8 §8): the read's error, the skeleton, or the check or reject form with its banner under it.
