"use client";

import { Dialog } from "@/components/overlays/dialog";
import { Button } from "@/components/ui/button";
import { fillTemplate, formatShortDay } from "@/lib/format";

import { type CauseForm, useCauseFeedback } from "../hooks/use-cause-feedback";
import { useCauseView } from "../hooks/use-cause-view";
import type { CauseFeedbackWords } from "../lib/cause-feedback-words";
import { focusCauseField } from "../lib/focus-cause-field";
import { focusTitle } from "../lib/focus-title";
import type { PartWords } from "../lib/worklist-words";
import { CauseFeedbackActions } from "./cause-feedback-actions";
import { CauseFeedbackBody } from "./cause-feedback-body";

export type CauseFeedbackRequest = {
  issueId: string;
  causeCode: string | null;
  form: CauseForm;
};

export type CauseFeedbackDialogProps = {
  workspaceId: string;
  request: CauseFeedbackRequest;
  open: boolean;
  words: PartWords<CauseFeedbackWords>;
  onClose: () => void;
  onCloseFocus?: (event: Event) => void;
};

export function CauseFeedbackDialog(props: CauseFeedbackDialogProps) {
  const { workspaceId, request, open, words, onClose, onCloseFocus } = props;
  const { own, states } = words;
  const state = useCauseFeedback({
    ...request,
    workspaceId,
    words: own,
    onClose,
  });
  const view = useCauseView(state, workspaceId, own);
  const { issue, cause } = state;
  const { gate } = view;
  const line = issue
    ? fillTemplate(own.line, {
        cell: issue.cell.name,
        kpi: issue.kpi.name,
        day: formatShortDay(issue.day),
      })
    : undefined;
  const focusFirst = (event: Event) =>
    view.rejecting && issue && focusCauseField("choice")
      ? event.preventDefault()
      : focusTitle(event);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={view.gone ? own.states.notFound : titleOf(view.rejecting, own)}
      description={line}
      closeLabel={own.close}
      onOpenAutoFocus={focusFirst}
      onCloseAutoFocus={onCloseFocus}
      onEscapeKeyDown={(event) =>
        (state.typed || view.sending) && event.preventDefault()
      }
      actions={
        view.gone || !gate || !cause ? (
          <Button onClick={onClose}>{own.close}</Button>
        ) : (
          <CauseFeedbackActions
            form={state.form}
            own={own}
            sending={view.sending}
            allowed={gate.allowed && !view.waiting}
            reason={view.waiting ? own.banners.rateLimited : gate.reason}
            onCancel={onClose}
            onAnother={state.showReject}
            onSave={view.rejecting ? state.reject : state.accept}
          />
        )
      }
    >
      <CauseFeedbackBody state={state} view={view} own={own} states={states} />
    </Dialog>
  );
}

function titleOf(rejecting: boolean, own: CauseFeedbackWords) {
  return rejecting ? own.reject.title : own.check.title;
}
// O8 (Cause feedback, O8 §4): the kit Dialog at 460 over the scrim, in its check or reject form, with its states, banners and actions.
