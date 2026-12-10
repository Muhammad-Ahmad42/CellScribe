import type { ReactNode } from "react";

import {
  mailboxPill,
  type PillSpec,
  queuePill,
  reportPill,
  spendPill,
} from "../lib/service-health-pills";
import type { Clock } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { ServiceHealth } from "../schemas/service-health-schema";
import { ServiceHealthMailbox } from "./service-health-mailbox";
import { ServiceHealthQueue } from "./service-health-queue";
import { ServiceHealthReport } from "./service-health-report";
import { ServiceHealthSpend } from "./service-health-spend";

type Part = { status: "ok" | "unavailable"; trace_id: string | null };

export type HealthCardSpec = {
  key: string;
  title: string;
  error: string;
  part: Part;
  pill: PillSpec | null;
  body: ReactNode;
};

type SpecInput = {
  workspaceId: string;
  health: ServiceHealth;
  clock: Clock;
  words: ServiceHealthWords;
};

function mailboxSpec({ health, words, ...shared }: SpecInput) {
  const { mailbox } = health;
  const value = mailbox.value;
  return {
    key: "mailbox",
    ...words.mailbox,
    part: mailbox,
    pill: value ? mailboxPill(value, words.pills) : null,
    body: value ? (
      <ServiceHealthMailbox {...shared} words={words} mailbox={value} />
    ) : null,
  };
}

function reportSpec({ health, words, ...shared }: SpecInput) {
  const { reports } = health;
  const value = reports.value;
  const shown = value?.find((each) => each.state === "late") ?? value?.[0];
  return {
    key: "reports",
    ...words.report,
    part: reports,
    pill: shown ? reportPill(shown, words.pills) : null,
    body: value ? (
      <ServiceHealthReport {...shared} words={words} reports={value} />
    ) : null,
  };
}

function queueSpec({ health, words, ...shared }: SpecInput) {
  const { queue } = health;
  const value = queue.value;
  return {
    key: "queue",
    ...words.queue,
    part: queue,
    pill: value ? queuePill(value, shared.clock, words.pills) : null,
    body: value ? (
      <ServiceHealthQueue {...shared} words={words} queue={value} />
    ) : null,
  };
}

function spendSpec({ health, words, clock }: SpecInput) {
  const spend = health.ai_spend;
  const value = spend.value;
  return {
    key: "spend",
    ...words.spend,
    part: spend,
    pill: value ? spendPill(value, words.pills) : null,
    body: value ? (
      <ServiceHealthSpend clock={clock} words={words} spend={value} />
    ) : null,
  };
}

export function healthCardSpecs(input: SpecInput): HealthCardSpec[] {
  return [
    mailboxSpec(input),
    reportSpec(input),
    queueSpec(input),
    spendSpec(input),
  ];
}
// What each of J21's four health cards shows (J21 §4.1): its title, error, part, pill and body, from the one health read.
