"use client";

import { useRef } from "react";

import { countsOf } from "../lib/invite-rows";
import type { InviteWords } from "../lib/invite-words";
import type { Invitation } from "../schemas/invitation-schema";
import { useInviteForm } from "./use-invite-form";
import { useInviteOptions } from "./use-invite-options";
import { useInviteRows } from "./use-invite-rows";
import { useInviteSend } from "./use-invite-send";

export type InvitePeopleProps = {
  words: InviteWords;
  organisationId: string;
  workspaceId: string | null;
  onClose: () => void;
  onSent: (sent: Invitation[]) => void;
};

export function useInvitePeople(props: InvitePeopleProps) {
  const { words, organisationId, workspaceId, onSent } = props;
  const read = useInviteOptions(organisationId);
  const api = useInviteForm(workspaceId, read.options);
  const addButton = useRef<HTMLButtonElement>(null);
  const { form, array } = api;
  const rows = useInviteRows({ form, array, words, workspaceId, addButton });
  const send = useInviteSend({
    organisationId,
    form,
    words,
    options: read.options,
    dropDraft: api.draft.drop,
    onSent,
  });
  return { read, api, rows, send, addButton, counts: countsOf(api.current) };
}
// O12's controls (O12 §5): the options read, the form with its draft, the rows' add and remove, the send, and the counts the labels use.
