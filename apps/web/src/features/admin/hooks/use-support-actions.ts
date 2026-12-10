"use client";

import { useState } from "react";

import { fillTemplate } from "@/lib/format";

import type { Clock } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import { granteeName, untilParts } from "../lib/support-grants-text";
import {
  type GrantValues,
  toGrantRequest,
} from "../schemas/support-grant-form-schema";
import type {
  GrantDuration,
  SupportGrant,
} from "../schemas/support-grants-schema";
import {
  endAccess,
  extendAccess,
  grantAccess,
} from "../store/support-grants-store";
import type { SupportAccessView } from "./use-support-access";
import { type SupportJob, useSupportWrites } from "./use-support-writes";

export const GRANT_BUTTON = "[data-support-grant]";

type Context = {
  workspaceId: string;
  view: SupportAccessView;
  words: ServiceHealthWords;
  clock: Clock;
};

const focusLater = (selector: string) =>
  requestAnimationFrame(() =>
    document.querySelector<HTMLElement>(selector)?.focus(),
  );

const activeFor = ({ view }: Context, match: (each: SupportGrant) => boolean) =>
  view.store.getState().resource.data?.active.find(match);

function grantJob(context: Context, values: GrantValues): SupportJob {
  const { workspaceId, view, words, clock } = context;
  const person = view.resource.data?.staff.people.find(
    (each) => each.id === values.granteeId,
  );
  const name = person?.display_name ?? "";
  const made = () =>
    activeFor(context, (each) => each.grantee.id === values.granteeId);
  return {
    id: "grant",
    action: "grant",
    name,
    run: () => grantAccess(view.store, workspaceId, toGrantRequest(values)),
    success: () =>
      fillTemplate(words.toasts.granted, {
        name,
        ...untilParts(made(), clock),
      }),
    after: () => focusLater(`[data-grantee="${CSS.escape(values.granteeId)}"]`),
  };
}

function extendJob(context: Context, held: SupportGrant, hours: GrantDuration) {
  const { workspaceId, view, words, clock } = context;
  const name = granteeName(held);
  const now = () => activeFor(context, (each) => each.id === held.id);
  return {
    id: held.id,
    action: "extend" as const,
    name,
    run: () => extendAccess(view.store, workspaceId, held, hours),
    success: () =>
      fillTemplate(words.toasts.extended, {
        name,
        ...untilParts(now(), clock),
      }),
  };
}

function endJob(context: Context, held: SupportGrant): SupportJob {
  const { workspaceId, view, words } = context;
  const name = granteeName(held);
  return {
    id: held.id,
    action: "end",
    name,
    run: () => endAccess(view.store, workspaceId, held),
    success: () => fillTemplate(words.toasts.ended, { name }),
    after: () => focusLater(GRANT_BUTTON),
  };
}

export function useSupportActions(context: Context) {
  const writes = useSupportWrites(context.view, context.words);
  const [extending, setExtending] = useState<string | null>(null);
  return {
    busy: writes.busy,
    extending,
    setExtending,
    grant: (values: GrantValues) => writes.perform(grantJob(context, values)),
    extend: (held: SupportGrant, hours: GrantDuration) =>
      writes.perform({
        ...extendJob(context, held, hours),
        after: () => setExtending(null),
      }),
    end: (held: SupportGrant) => writes.perform(endJob(context, held)),
  };
}
// J21's three writes as jobs (J21 §7): grant, extend and end, their toasts from the list read after, and where focus goes next.
