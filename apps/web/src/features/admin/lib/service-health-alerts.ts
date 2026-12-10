import { fillTemplate, formatInstantDay, formatShortDay } from "@/lib/format";

import type {
  HealthAlert,
  HealthAlertKind,
} from "../schemas/service-health-schema";
import {
  type Clock,
  clockText,
  lateText,
  money,
  plural,
} from "./service-health-text";
import type { ServiceHealthWords } from "./service-health-words";

type AlertTarget =
  "settings.dataSources" | "analyses.dataHealth" | "emailAgent.jobs";

export type AlertLink = { label: string; id: AlertTarget; loadId?: string };

export type AlertText = { lead: string; rest: string; link: AlertLink | null };

type Words = ServiceHealthWords["alerts"];
type Build = (alert: HealthAlert, clock: Clock, a: Words) => AlertText;

const time = (at: string | undefined, clock: Clock) =>
  at ? clockText(at, clock) : "";

const sources = (a: Words): AlertLink => ({
  label: a.openSources,
  id: "settings.dataSources",
});

const health = (a: Words, loadId: string | undefined): AlertLink | null =>
  loadId ? { label: a.openHealth, id: "analyses.dataHealth", loadId } : null;

function spendValues({ params }: HealthAlert, clock: Clock) {
  const { spent = 0, budget = 0, currency = "", resets_at } = params;
  return {
    spent: money(spent, currency),
    budget: money(budget, currency),
    time: time(resets_at, clock),
  };
}

const BUILDERS: Record<HealthAlertKind, Build> = {
  mailbox_disconnected: (alert, clock, a) => ({
    lead: fillTemplate(a.mailboxDisconnectedLead, {
      time: clockText(alert.since, clock),
    }),
    rest: a.mailboxDisconnected,
    link: sources(a),
  }),
  report_late: ({ params: p }, clock, a) => ({
    lead: fillTemplate(a.reportLateLead, {
      late: lateText(p.late_minutes ?? 0, a),
    }),
    rest: fillTemplate(a.reportLate, {
      usual: p.usual_at ?? "",
      day: p.last_arrived_at
        ? formatInstantDay(p.last_arrived_at, clock.zone)
        : "",
      time: time(p.last_arrived_at, clock),
    }),
    link: sources(a),
  }),
  data_health_low: ({ params: p }, _clock, a) => ({
    lead: fillTemplate(a.dataHealthLowLead, {
      day: p.day ? formatShortDay(p.day) : "",
      score: p.score ?? 0,
      threshold: p.threshold ?? 0,
    }),
    rest: a.dataHealthLow,
    link: health(a, p.load_id),
  }),
  ai_spend_over: (alert, clock, a) => ({
    lead: a.aiSpendOverLead,
    rest: fillTemplate(a.aiSpendOver, spendValues(alert, clock)),
    link: null,
  }),
  ai_spend_stopped: (alert, clock, a) => ({
    lead: a.aiSpendStoppedLead,
    rest: fillTemplate(a.aiSpendStopped, spendValues(alert, clock)),
    link: null,
  }),
  jobs_waiting: ({ params: p }, clock, a) => ({
    lead: plural(
      p.job_count ?? 0,
      a.jobsWaitingLeadOne,
      a.jobsWaitingLeadOther,
    ),
    rest: fillTemplate(a.jobsWaiting, {
      time: time(p.oldest_waiting_at, clock),
    }),
    link: { label: a.openQueue, id: "emailAgent.jobs" },
  }),
  parse_failed: (alert, clock, a) => ({
    lead: a.parseFailedLead,
    rest: fillTemplate(a.parseFailed, {
      file: alert.params.file_name ?? "",
      day: formatInstantDay(alert.since, clock.zone),
      time: clockText(alert.since, clock),
    }),
    link: health(a, alert.params.load_id),
  }),
};

export function alertText(
  alert: HealthAlert,
  clock: Clock,
  words: ServiceHealthWords,
): AlertText {
  return BUILDERS[alert.kind](alert, clock, words.alerts);
}
// What each of J21's alert banners says and links to (J21 §8), from the alert's kind and figures.
