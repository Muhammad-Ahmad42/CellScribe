import { ActionButton } from "@/components/ui/action-button";
import { Button } from "@/components/ui/button";

import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import type { CauseForm } from "../hooks/use-cause-feedback";

type CauseFeedbackActionsProps = {
  form: CauseForm;
  own: CauseFeedbackWords;
  sending: boolean;
  allowed: boolean;
  reason?: string;
  onCancel: () => void;
  onAnother: () => void;
  onSave: () => void;
};

export function CauseFeedbackActions(props: CauseFeedbackActionsProps) {
  const { form, own, sending, allowed, reason, onCancel, onAnother, onSave } =
    props;
  const check = form === "check";
  return (
    <div className="flex gap-2 max-tablet:w-full max-tablet:flex-col">
      <Button disabled={sending} onClick={check ? onAnother : onCancel}>
        {check ? own.check.another : own.cancel}
      </Button>
      <ActionButton
        kind="primary"
        loading={sending}
        allowed={allowed}
        reason={reason}
        onClick={onSave}
      >
        {check ? own.check.accept : own.reject.submit}
      </ActionButton>
    </div>
  );
}
// O8's actions (O8 §4, §7): "Choose another" and "Accept cause", or "Cancel" and "Reject cause"; the main one says why it waits.
