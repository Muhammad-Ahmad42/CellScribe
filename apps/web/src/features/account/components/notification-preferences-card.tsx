"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";

import {
  type CardBodyProps,
  NotificationPreferencesCardBody,
} from "./notification-preferences-card-body";

export function NotificationPreferencesCard(props: CardBodyProps) {
  const id = useId();
  const { status } = props.resource;
  const busy = status === "loading" || status === "idle";
  return (
    <Card
      asChild
      padding="none"
      className="overflow-hidden"
      aria-busy={busy || undefined}
    >
      <section aria-labelledby={`${id}-title`}>
        <div className="flex flex-col gap-stack-text px-card-inline pt-card-head-start pb-3">
          <h2 id={`${id}-title`} className="text-card-heading">
            {props.words.cardTitle}
          </h2>
          <p className="text-meta text-text-muted">{props.words.cardLine}</p>
        </div>
        <NotificationPreferencesCardBody {...props} />
      </section>
    </Card>
  );
}
// J2's card (J2 §4, §12): a section named by its "Email" head, busy while its rows load, then its body.
