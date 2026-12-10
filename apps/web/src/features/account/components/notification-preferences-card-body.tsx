"use client";

import type { ReactNode } from "react";

import type { AccessWords } from "@/components/feedback/access-words";
import { PartError } from "@/components/feedback/part-error";
import type { Resource } from "@/lib/store";

import type { PreferencesWords } from "../lib/notification-preferences-words";
import type { NotificationPreferences } from "../schemas/notification-preferences-schema";
import { NotificationPreferencesSkeleton } from "./notification-preferences-skeleton";

export type CardBodyProps = {
  resource: Resource<NotificationPreferences>;
  words: PreferencesWords;
  access: AccessWords;
  onRetry: () => void;
  children: ReactNode;
};

export function NotificationPreferencesCardBody(props: CardBodyProps) {
  const { resource, words, access, onRetry, children } = props;
  if (resource.status === "error") {
    const error = resource.error;
    return (
      <div className="px-card-inline pb-card-block">
        <PartError nested title={words.error} {...{ error, access, onRetry }} />
      </div>
    );
  }
  if (resource.status === "empty") {
    return (
      <div className="flex flex-col gap-2 px-card-inline pb-card-block">
        <span className="font-semibold">{words.empty.title}</span>
        <span className="text-meta text-text-muted">{words.empty.line}</span>
      </div>
    );
  }
  if (resource.status !== "ready") return <NotificationPreferencesSkeleton />;
  return children;
}
// The inside of J2's card (J2 §8): the rows when ready, skeleton rows meanwhile, the empty lines, or the error with Retry.
