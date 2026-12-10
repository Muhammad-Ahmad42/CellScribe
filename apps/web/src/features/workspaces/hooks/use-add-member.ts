"use client";

import { useState } from "react";

import { useVerifyAgain } from "@/components/feedback/use-verify-again";
import type { AppError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import { useSessionActions } from "@/lib/session";
import { useToast } from "@/lib/toasts";

import { refusalOf } from "../lib/workspace-access-errors";
import type { WorkspaceAccessWords } from "../lib/workspace-access-words";
import {
  type AddMemberValues,
  toMembershipCreate,
} from "../schemas/add-member-schema";
import type { Membership } from "../schemas/workspace-access-schema";
import { addMembership } from "../store/memberships-actions";
import type { MembershipListStore } from "../store/memberships-store";
import type { AccessForm } from "./use-access-form";

type AddMemberInput = {
  store: MembershipListStore;
  organisationId: string;
  words: WorkspaceAccessWords;
  access: AccessForm;
  onAdded: (row: Membership) => void;
};

function useRefusal({ words, access }: AddMemberInput) {
  const { show } = useToast();
  const { refresh } = useSessionActions();
  const [failed, setFailed] = useState<string | null>(null);
  const [mfa, setMfa] = useState(false);
  const refuse = (error: AppError, name: string) => {
    const filled = { name, workspace: access.space?.name ?? "" };
    const focus = { shouldFocus: true };
    const refusal = refusalOf(error);
    if (refusal === "mfa") {
      setMfa(true);
    } else if (refusal === "exists") {
      const message = fillTemplate(words.form.errors.exists, filled);
      access.form.setError("personId", { message }, focus);
    } else if (refusal === "roleNotOffered") {
      const message = words.form.errors.roleNotOffered;
      access.form.setError("role", { message }, focus);
    } else if (refusal === "forbidden") {
      show({ tone: "alert", message: words.toasts.forbidden });
      void refresh();
    } else {
      setFailed(fillTemplate(words.form.addFailed, filled));
    }
  };
  const clear = () => {
    setFailed(null);
    setMfa(false);
  };
  return { failed, mfa, refuse, clear };
}

export function useAddMember(input: AddMemberInput) {
  const { store, organisationId, words, access, onAdded } = input;
  const { show } = useToast();
  const refusal = useRefusal(input);
  const [busy, setBusy] = useState(false);
  const nameOf = (personId: string) =>
    access.people.resource.data?.find(({ id }) => id === personId)
      ?.display_name ?? "";
  const submit = async (values: AddMemberValues) => {
    setBusy(true);
    refusal.clear();
    const body = toMembershipCreate(values);
    const outcome = await addMembership(store, organisationId, body);
    setBusy(false);
    if (!outcome.ok) return refusal.refuse(outcome.error, nameOf(body.user_id));
    const { user, workspace, role } = outcome.value;
    const filled = { name: user.display_name, workspace: workspace.name };
    const message = fillTemplate(words.toasts.added, {
      ...filled,
      role: role.label,
    });
    show({ tone: "status", message });
    onAdded(outcome.value);
  };
  const { failed, mfa } = refusal;
  return { busy, failed, mfa, verify: useVerifyAgain(), submit, nameOf };
}
// Sends I2's add (I2 §7): a toast and the new row; the fresh check, 409 under Person, 422 under Role, 403 in a toast, else a banner.
