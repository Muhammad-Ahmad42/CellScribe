"use client";

import { useEffect } from "react";
import type { UseFormReturn } from "react-hook-form";

import { offered } from "../lib/invite-rows";
import type { MembershipOptions } from "../schemas/invitation-schema";
import type { InviteValues } from "../schemas/invite-people-schema";

export function useOfferedWorkspaces(
  form: UseFormReturn<InviteValues>,
  options: MembershipOptions | null,
) {
  useEffect(() => {
    if (!options) return;
    form.getValues("people").forEach(({ workspaceIds }, row) => {
      const left = workspaceIds.filter((id) => offered(id, options) !== null);
      if (left.length === workspaceIds.length) return;
      form.setValue(`people.${row}.workspaceIds`, left);
    });
  }, [form, options]);
}
// Takes out a chosen workspace the options no longer list (a kept draft's, O12 §6), so nothing hidden is counted or sent.
