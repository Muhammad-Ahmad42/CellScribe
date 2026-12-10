"use client";

import { useEffect, useId, useState } from "react";
import { Controller } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import {
  type ApprovalReason,
  fillWords,
  type RejectStatus,
  type RejectText,
  type RejectValues,
} from "@/lib/approvals";

import { Dialog } from "./dialog";
import { RejectBanner } from "./reject-banner";
import { RejectReasonGroup } from "./reject-reason-group";
import { useFirstFocus } from "./use-reject-focus";
import { useRejectForm } from "./use-reject-form";

export type RejectDialogProps = {
  open: boolean;
  subject: RejectText;
  reasons: readonly ApprovalReason[] | null;
  reasonsFailed?: boolean;
  status: RejectStatus;
  draft?: RejectValues | null;
  onDraftChange?: (values: RejectValues) => void;
  onSubmit: (values: RejectValues) => void;
  onClose: () => void;
};

function useWaiting(status: RejectStatus): boolean {
  const [expired, setExpired] = useState<RejectStatus | null>(null);
  useEffect(() => {
    if (status.kind !== "rate_limited") return;
    const timer = setTimeout(() => setExpired(status), status.seconds * 1000);
    return () => clearTimeout(timer);
  }, [status]);
  return status.kind === "rate_limited" && expired !== status;
}

export function RejectDialog(props: RejectDialogProps) {
  const { open, subject, reasons, status, onClose } = props;
  const { form, reasons: group, submit } = useRejectForm(props);
  const firstFocus = useFirstFocus(group, reasons !== null);
  const sending = status.kind === "sending";
  const waiting = useWaiting(status);
  const statusId = useId();
  const errors = form.formState.errors;
  const problem = (message: string | undefined) =>
    message
      ? (subject.errors[message as keyof RejectText["errors"]] ?? message)
      : undefined;
  const actions = (
    <div className="flex gap-2 max-tablet:w-full max-tablet:flex-col">
      <Button disabled={sending} onClick={onClose}>
        {subject.cancel}
      </Button>
      <Button
        kind="danger"
        loading={sending}
        aria-label={subject.submitName}
        aria-disabled={reasons && !waiting ? undefined : true}
        aria-describedby={reasons ? undefined : statusId}
        onClick={() => {
          if (!sending && !waiting && reasons) void submit();
        }}
      >
        {subject.submit}
      </Button>
    </div>
  );
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      keepOnOutside
      onEscapeKeyDown={(event) => sending && event.preventDefault()}
      onOpenAutoFocus={firstFocus}
      title={subject.title}
      description={<span className="text-body">{subject.line}</span>}
      actions={actions}
    >
      <RejectBanner
        text={subject}
        status={status}
        reasonsFailed={props.reasonsFailed}
      />
      <Controller
        control={form.control}
        name="reasonCode"
        render={({ field }) => (
          <RejectReasonGroup
            ref={group}
            label={subject.reason}
            reasons={reasons}
            value={field.value}
            onChange={field.onChange}
            disabled={sending}
            error={problem(errors.reasonCode?.message)}
          />
        )}
      />
      <Field
        label={subject.field}
        help={subject.help}
        error={problem(errors.note?.message)}
      >
        {(control) => (
          <Textarea
            {...control}
            {...form.register("note")}
            disabled={sending}
            placeholder={subject.placeholder}
            className="in-data-[theme^=light]:placeholder:text-[color:revert]"
          />
        )}
      </Field>
      <span id={statusId} role="status" className="sr-only">
        {sending
          ? fillWords(subject.sending, { object: subject.object })
          : null}
        {reasons ? null : subject.loading}
      </span>
    </Dialog>
  );
}
// O7 (Reject with reason): a form dialog of 460 that the scrim never closes; chips, an optional note and the opener's write status.
