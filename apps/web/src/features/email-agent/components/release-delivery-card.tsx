"use client";

import { useId } from "react";

import { Card } from "@/components/ui/card";

import { approvalValue, deliveryValue } from "../lib/run-release";
import type { RunWords } from "../lib/run-words";
import type { AgentRun } from "../schemas/agent-run-schema";
import { RunRecipients } from "./run-recipients";
import { TimedText } from "./timed-text";

type ReleaseDeliveryCardProps = {
  run: AgentRun;
  words: RunWords;
  zone: string;
  you: boolean;
  externalShown: boolean;
};

export function ReleaseDeliveryCard(props: ReleaseDeliveryCardProps) {
  const { run, words, zone, you, externalShown } = props;
  const headingId = useId();
  const w = words.release;
  const timed = { zone, name: words.header.timeName };
  const recipients = (list: AgentRun["delivery"]["to"]) => (
    <RunRecipients
      list={list}
      dash={w.none}
      outside={w.outside}
      externalShown={externalShown}
    />
  );
  return (
    <Card asChild padding="screen" className="flex flex-col gap-3">
      <section aria-labelledby={headingId}>
        <h2 id={headingId} className="text-card-heading">
          {w.title}
        </h2>
        <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-meta-list gap-y-2 text-secondary">
          <dt className="text-text-muted">{w.rule}</dt>
          <dd className="m-0 wrap-anywhere">
            {run.release?.rule_label ?? w.none}
          </dd>
          <dt className="text-text-muted">{w.approval}</dt>
          <dd className="m-0">
            <TimedText line={approvalValue(run, w, you)} {...timed} />
          </dd>
          <dt className="text-text-muted">{w.to}</dt>
          <dd className="m-0">{recipients(run.delivery.to)}</dd>
          {run.delivery.cc.length ? (
            <>
              <dt className="text-text-muted">{w.cc}</dt>
              <dd className="m-0">{recipients(run.delivery.cc)}</dd>
            </>
          ) : null}
          <dt className="text-text-muted">{w.delivery}</dt>
          <dd className="m-0">
            <TimedText line={deliveryValue(run, w)} {...timed} />
          </dd>
        </dl>
      </section>
    </Card>
  );
}
// F3's release and delivery (F3 §4.1, §8): the rule, the approval, the To and Cc lines and how the delivery stands.
