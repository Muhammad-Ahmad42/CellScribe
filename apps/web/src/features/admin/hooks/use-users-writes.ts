"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { useVerifyAgain } from "@/components/feedback/use-verify-again";
import type { TemplateValues } from "@/lib/format";
import { fillTemplate } from "@/lib/format";
import { hrefFor } from "@/lib/navigation";
import { useSessionActions } from "@/lib/session";
import type { WriteOutcome } from "@/lib/store";
import { useToast } from "@/lib/toasts";

import { type UsersAction, writeFailure } from "../lib/users-write-flow";
import type { UsersPageWords } from "../lib/users-words";
import type {
  OrganisationInvitation,
  OrganisationUser,
} from "../schemas/users-schema";
import { changeInvitation, changePerson } from "../store/users-store";
import type { useUsersLists } from "./use-users-lists";

type Lists = ReturnType<typeof useUsersLists>;
type Run = () => Promise<WriteOutcome<unknown>>;
type Job = {
  id: string;
  action: UsersAction;
  values: TemplateValues;
  run: Run;
};

export function focusPersonState(id: string) {
  const cells = document.querySelectorAll<HTMLElement>(
    `[data-person-state="${CSS.escape(id)}"]`,
  );
  [...cells].find((cell) => cell.getClientRects().length > 0)?.focus();
}

function useJobs(words: UsersPageWords, lists: Lists, organisationId: string) {
  const { show } = useToast();
  const { refresh } = useSessionActions();
  const router = useRouter();
  const verifyAgain = useVerifyAgain();
  const [busy, setBusy] = useState<readonly string[]>([]);
  const settle = (job: Job) => {
    const message = fillTemplate(words.toasts[job.action], job.values);
    if (job.action !== "reactivate") return show({ tone: "status", message });
    const href = hrefFor("organisation.memberships", { organisationId });
    const onAct = () => router.push(href);
    show({
      tone: "status",
      message,
      action: { label: words.toasts.openAccess, onAct },
    });
  };
  const perform = async (job: Job): Promise<void> => {
    setBusy((held) => [...held, job.id]);
    const outcome = await job.run();
    setBusy((held) => held.filter((id) => id !== job.id));
    if (outcome.ok) return void settle(job);
    const failure = writeFailure(words, job.action, outcome.error, job.values);
    const retry = { label: words.toasts.retry, onAct: () => void perform(job) };
    const verify = { label: words.toasts.verify, onAct: verifyAgain };
    const action =
      failure.next === "retry"
        ? retry
        : failure.next === "verify"
          ? verify
          : undefined;
    show({ tone: failure.tone, message: failure.message, action });
    if (failure.next === "refreshAccess") void refresh();
    if (failure.next === "reload") void lists.people.retry();
    if (failure.next === "reload") void lists.invitations.retry();
  };
  return { busy, perform };
}

type PersonAction = "deactivate" | "reactivate";

const personRun =
  (
    lists: Lists,
    organisationId: string,
    who: OrganisationUser,
    action: PersonAction,
  ) =>
  async () => {
    const { store } = lists.people;
    const outcome = await changePerson(store, organisationId, who.id, action);
    if (outcome.ok && action === "deactivate") {
      lists.invitations.retry();
      requestAnimationFrame(() => focusPersonState(who.id));
    }
    return outcome;
  };

export function useUsersWrites(
  words: UsersPageWords,
  lists: Lists,
  organisationId: string,
) {
  const { busy, perform } = useJobs(words, lists, organisationId);
  const person = (who: OrganisationUser, action: PersonAction) =>
    perform({
      id: who.id,
      action,
      values: { name: who.display_name },
      run: personRun(lists, organisationId, who, action),
    });
  const invitation = (
    item: OrganisationInvitation,
    action: "resend" | "withdraw",
  ) =>
    perform({
      id: item.id,
      action,
      values: { email: item.email },
      run: () =>
        changeInvitation(
          lists.invitations.store,
          organisationId,
          item.id,
          action,
        ),
    });
  return { busy, person, invitation };
}
// J3's writes (J3 §7): one request per click with its row busy, the success toasts, and each failure's toast with Retry, reload or refresh.
