"use client";

import { useId } from "react";

import { Banner } from "@/components/ui/banner";
import { triangleAlertGlyph } from "@/components/ui/icons";
import {
  type SendClose,
  type SendDecide,
  type SendSubjectType,
  type SendText,
  useConfirmSend,
} from "@/lib/approvals";
import { displayName, fillTemplate } from "@/lib/format";

import { Dialog } from "./dialog";
import { SendActions } from "./send-actions";
import { SendBody } from "./send-body";
import { SendScroll } from "./send-scroll";
import { SendStatusBanner } from "./send-status-banner";
import { useSendFocus, useSendWait } from "./use-send-focus";

export type SendOpening = {
  approvalId: string;
  subjectType: SendSubjectType;
  secondary: "back" | "cancel";
};

export type ConfirmSendDialogProps = {
  opening: SendOpening;
  words: SendText;
  decide: SendDecide;
  onClose: (close: SendClose) => void;
};

export function ConfirmSendDialog(props: ConfirmSendDialogProps) {
  const { opening, words, decide, onClose } = props;
  const id = useId();
  const [warningId, reasonId] = [`${id}-warning`, `${id}-reason`];
  const { outgoing, status, held, press } = useConfirmSend({
    approvalId: opening.approvalId,
    decide,
    onClose,
  });
  const { message } = outgoing;
  const sending = status.kind === "sending";
  const waiting = useSendWait(status);
  const focus = useSendFocus(warningId);
  const secondary = opening.secondary === "back" ? words.back : words.cancel;
  const to = displayName(message?.to[0]?.label ?? "");
  const name = message
    ? fillTemplate(words.approveName, { to })
    : words.approve;
  return (
    <Dialog
      open
      size="preview"
      title={words.title}
      closeLabel={words.close}
      onOpenChange={(next) => {
        if (!next && !sending) onClose({ kind: "cancel" });
      }}
      onEscapeKeyDown={(event) => sending && event.preventDefault()}
      onOpenAutoFocus={focus.onOpenAutoFocus}
      onCloseAutoFocus={(event) => event.preventDefault()}
      actions={
        <SendActions
          approve={words.approve}
          secondary={secondary}
          secondaryRef={focus.secondary}
          name={name}
          sending={sending}
          blocked={!message || held || waiting}
          reasonId={reasonId}
          onSecondary={() => onClose({ kind: opening.secondary })}
          onApprove={press}
        />
      }
    >
      <Banner id={warningId} tone="warning" icon={triangleAlertGlyph}>
        {words.warning}
      </Banner>
      <SendStatusBanner status={status} words={words} />
      <SendScroll label={words.messageArea} busy={outgoing.loading}>
        <SendBody outgoing={outgoing} words={words} reasonId={reasonId} />
      </SendScroll>
      {held ? null : (
        <span id={reasonId} className="sr-only">
          {outgoing.loading ? words.loading : words.loadFirst}
        </span>
      )}
      <span role="status" className="sr-only">
        {sending ? words.sending : null}
      </span>
    </Dialog>
  );
}
// O6 (Confirm external send): a dialog of 560 that shows who receives the message and what arrives, and sends it only when confirmed.
