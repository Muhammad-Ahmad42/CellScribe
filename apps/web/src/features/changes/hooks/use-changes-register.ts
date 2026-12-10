"use client";

import { useEffect, useState } from "react";

import { fillTemplate } from "@/lib/format";
import { useZoneClock } from "@/lib/reads";
import { useFlag } from "@/lib/session";
import { useConfirmLeave } from "@/lib/unsaved";

import type { ChangesWords } from "../lib/changes-words";
import type { ChangeRegistered } from "../schemas/changes-schema";
import { useCellSearch, useChangesKpis } from "./use-changes-choices";
import { useChangesRegisterForm } from "./use-changes-register-form";
import { useChangesRegisterSend } from "./use-changes-register-send";

export type ChangesRegisterConfig = {
  workspaceId: string;
  words: ChangesWords;
  onClose: () => void;
  onRegistered: (change: ChangeRegistered) => void;
};

const FIRST = '[data-changes-register] [name="summary"]';

export function useChangesRegister(config: ChangesRegisterConfig) {
  const { workspaceId, words, onClose } = config;
  const { zone } = useZoneClock(workspaceId);
  const api = useChangesRegisterForm(words);
  const send = useChangesRegisterSend({ ...config, zone, api });
  const search = useCellSearch(workspaceId);
  const kpis = useChangesKpis(workspaceId);
  const field = useFlag("field");
  const confirmLeave = useConfirmLeave();
  const [heard, setHeard] = useState("");
  useEffect(() => {
    document.querySelector<HTMLElement>(FIRST)?.focus();
  }, []);
  const say = ({ cell, added }: { cell: string; added: boolean }) => {
    const template = added ? words.announce.added : words.announce.removed;
    setHeard(fillTemplate(template, { cellName: cell }));
  };
  const cancel = async () => {
    if (api.dirty && !(await confirmLeave("leave"))) return;
    api.dropDraft();
    onClose();
  };
  const kpiOptions = kpis.resource.data?.data ?? [];
  return { api, send, search, kpiOptions, zone, field, heard, say, cancel };
}

export type ChangesRegister = ReturnType<typeof useChangesRegister>;
// D9's register form screen state (D9 §7): the form, the send, the cell search, the KPIs, the zone, the guard on Cancel, the polite line.
