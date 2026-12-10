"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { type FieldErrors, useForm, useWatch } from "react-hook-form";

import {
  EMPTY_REJECT,
  rejectFormSchema,
  type RejectStatus,
  type RejectValues,
} from "@/lib/approvals";
import { zodResolver } from "@/lib/forms";
import { useUnsaved } from "@/lib/unsaved";

import { focusReason } from "./use-reject-focus";

type RejectFormOptions = {
  open: boolean;
  draft?: RejectValues | null;
  status: RejectStatus;
  onDraftChange?: (values: RejectValues) => void;
  onSubmit: (values: RejectValues) => void;
};

export function useRejectForm(options: RejectFormOptions) {
  const { open, draft, status, onDraftChange, onSubmit } = options;
  const form = useForm<RejectValues>({
    resolver: zodResolver(rejectFormSchema),
    defaultValues: draft ?? EMPTY_REJECT,
    reValidateMode: "onChange",
    shouldFocusError: false,
  });
  const reasons = useRef<HTMLDivElement>(null);
  const { reset, setError, setFocus, control } = form;
  const [reasonCode, note] = useWatch({
    control,
    name: ["reasonCode", "note"],
  });
  useUnsaved(open && (reasonCode !== "" || note !== ""));
  const restore = useEffectEvent(() => reset(draft ?? EMPTY_REJECT));
  const keep = useEffectEvent((values: RejectValues) =>
    onDraftChange?.(values),
  );
  useEffect(() => {
    if (open) restore();
  }, [open]);
  useEffect(() => {
    if (open) keep({ reasonCode, note });
  }, [open, reasonCode, note]);
  useEffect(() => {
    if (status.kind !== "invalid") return;
    setError(status.field, { type: "server", message: status.message });
    if (status.field === "note") setFocus("note");
    else focusReason(reasons.current);
  }, [status, setError, setFocus]);
  const invalid = (errors: FieldErrors<RejectValues>) => {
    if (errors.reasonCode) focusReason(reasons.current);
    else setFocus("note");
  };
  const submit = () => form.handleSubmit(onSubmit, invalid)();
  return { form, reasons, submit };
}
// O7's form state in React Hook Form: the draft restored on open and kept as typed, the checks, and focus on the first field in error.
