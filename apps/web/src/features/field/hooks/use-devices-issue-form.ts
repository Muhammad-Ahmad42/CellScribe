"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";

import {
  ISSUE_DEFAULTS,
  type IssueValues,
  issueResolver,
} from "../schemas/devices-issue-schema";

type IssueFormInput = {
  problem: string;
  issue: (ownerId: string) => Promise<boolean>;
  onIssued: () => void;
};

export function useDevicesIssueForm({
  problem,
  issue,
  onIssued,
}: IssueFormInput) {
  const form = useForm<IssueValues>({
    resolver: issueResolver(problem),
    defaultValues: ISSUE_DEFAULTS,
    reValidateMode: "onSubmit",
  });
  const [busy, setBusy] = useState(false);
  const ownerId = useWatch({ control: form.control, name: "ownerId" });
  const submit = form.handleSubmit(async (values) => {
    setBusy(true);
    const issued = await issue(values.ownerId);
    setBusy(false);
    if (!issued) return;
    form.reset(ISSUE_DEFAULTS);
    onIssued();
  });
  const choose = (next: string) => {
    form.setValue("ownerId", next, { shouldDirty: true });
    form.clearErrors("ownerId");
  };
  return { form, ownerId, busy, choose, submit: () => void submit() };
}

export type DevicesIssueForm = ReturnType<typeof useDevicesIssueForm>;
// J16's code panel form: the owner chosen in React Hook Form, kept when the check fails, cleared once the code is issued.
