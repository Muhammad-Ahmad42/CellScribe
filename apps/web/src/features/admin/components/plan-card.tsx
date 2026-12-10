"use client";

import { useRef, useState } from "react";

import { ActionButton } from "@/components/ui/action-button";
import { Card } from "@/components/ui/card";
import { CardHead } from "@/components/ui/card-head";

import type { ChangeRequest } from "../hooks/use-plans-writes";
import type { PlansWords } from "../lib/plans-words";
import type { SubscriptionRead } from "../schemas/plans-schema";
import { ChangePlanPanel } from "./change-plan-panel";
import { PlanRows } from "./plan-rows";

type PlanCardProps = {
  read: SubscriptionRead;
  zone: string;
  words: PlansWords;
  onChange: (request: ChangeRequest) => Promise<boolean>;
};

export function PlanCard({ read, zone, words, onChange }: PlanCardProps) {
  const { subscription } = read;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (!subscription) return null;
  const reason = read.withheld_actions.find(
    (each) => each.action === "change_plan",
  );
  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => trigger.current?.focus());
  };
  const label =
    subscription.status === "pilot" ? words.plan.choose : words.plan.change;
  const allowed = read.allowed_actions.includes("change_plan");
  return (
    <Card
      asChild
      padding="screen"
      tone={subscription.status === "past_due" ? "tint" : "default"}
      edge={subscription.status === "past_due" ? "warning" : "none"}
      className="flex flex-col gap-card-tight"
    >
      <section aria-label={words.plan.title}>
        <CardHead title={words.plan.title}>
          <ActionButton
            ref={trigger}
            size="sm"
            kind="secondary"
            allowed={allowed && !open}
            reason={reason?.reason}
            aria-expanded={open}
            className="max-tablet:w-full"
            onClick={() => setOpen(true)}
          >
            {label}
          </ActionButton>
        </CardHead>
        <PlanRows subscription={subscription} zone={zone} words={words.plan} />
        {open ? (
          <ChangePlanPanel
            {...{ subscription, zone, words, onChange }}
            onClose={close}
          />
        ) : null}
      </section>
    </Card>
  );
}
// J18's Plan card (J18 §4): its rows, "Change plan" or "Choose a plan" at the end of the head, and the change panel under the rows.
