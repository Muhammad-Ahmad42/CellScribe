"use client";

import { useEffect, useState } from "react";
import type { UseFormReturn } from "react-hook-form";

import { useFocusWhenIdle } from "@/lib/forms";
import { useSessionActions } from "@/lib/session";
import { useScopedStore } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import { focusFirstInvalid } from "../lib/focus-first-invalid";
import type { SendBanner } from "../lib/invite-flow";
import { runSend } from "../lib/invite-send-flow";
import type { InviteWords } from "../lib/invite-words";
import type {
  Invitation,
  MembershipOptions,
} from "../schemas/invitation-schema";
import type { InviteValues } from "../schemas/invite-people-schema";
import { createSendStore, sendStoreKey } from "../store/invite-people-store";

type SendOptions = {
  organisationId: string;
  form: UseFormReturn<InviteValues>;
  words: InviteWords;
  options: MembershipOptions | null;
  dropDraft: () => void;
  onSent: (sent: Invitation[]) => void;
};

function useRateWait(banner: SendBanner | null, seconds: number) {
  const [done, setDone] = useState<SendBanner | null>(null);
  useEffect(() => {
    if (banner?.stop !== "wait") return;
    const timer = setTimeout(() => setDone(banner), seconds * 1000);
    return () => clearTimeout(timer);
  }, [banner, seconds]);
  return banner?.stop === "wait" && done !== banner;
}

export function useInviteSend(config: SendOptions) {
  const { organisationId, form } = config;
  const store = useScopedStore(sendStoreKey(organisationId), createSendStore);
  const { refresh } = useSessionActions();
  const { show } = useToast();
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<{
    banner: SendBanner | null;
    wait: number;
  }>({ banner: null, wait: 0 });
  const waiting = useRateWait(shown.banner, shown.wait);
  const context = {
    ...config,
    store,
    setBusy,
    setBanner: (banner: SendBanner | null, wait: number) =>
      setShown({ banner, wait }),
    setRow: (row: number, field: string, message: string) =>
      form.setError(`people.${row}.${field}` as `people.${number}.email`, {
        message,
      }),
    focusInvalid: useFocusWhenIdle<true>(busy, () => focusFirstInvalid()),
    toast: (message: string) => show({ tone: "status", message }),
    refreshAccess: () => void refresh(),
  };
  const submit = () =>
    form.handleSubmit(
      (values) => runSend(context, values),
      () => focusFirstInvalid(),
    )();
  return { busy, banner: shown.banner, waiting, submit };
}
// O12's send hook (O12 §7): the busy and banner state, the wait after a 429, and the submit that checks the form first.
