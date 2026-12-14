import type { Notification } from "../schemas/notification-schema";
import type { NotificationsWords } from "./notification-words";
import { fill } from "./fill";
import {
  dayLabel,
  notificationTime,
  type ZoneClock,
} from "./notification-time";

export interface NotificationText {
  title: string;
  line: string;
}

type Of<K extends Notification["kind"]> = Extract<Notification, { kind: K }>;
type Context = { words: NotificationsWords; clock: ZoneClock; time: string };
type Present<K extends Notification["kind"]> = (
  item: Of<K>,
  context: Context,
) => NotificationText;

const plain = new Intl.NumberFormat("en");

function money(amount: number | undefined, currency = "USD"): string {
  return new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    currencyDisplay: "code",
  }).format(amount ?? 0);
}

const withUnit = (value: number, unit: string) =>
  unit === "%" ? `${plain.format(value)}%` : `${plain.format(value)} ${unit}`;

function issuesOf(count: number, { none, one, other }: Record<string, string>) {
  const form = count === 0 ? none : count === 1 ? one : other;
  return fill(form ?? "", { count: plain.format(count) });
}

const serviceAlert: Present<"service_alert"> = (
  { params },
  { words, clock, time },
) => {
  const kind = words.kinds.serviceAlert;
  const values = {
    time,
    usual: params.usual_at ?? "",
    day: params.day ? dayLabel(params.day, clock) : "",
    score: params.score ?? "",
    spent: money(params.spent, params.currency),
    budget: money(params.budget, params.currency),
    file: params.file_name ?? "",
  };
  return {
    title: kind.titles[params.alert_kind] ?? "",
    line: fill(kind.lines[params.alert_kind] ?? "{time}", values),
  };
};

const PRESENT: { [K in Notification["kind"]]: Present<K> } = {
  approval_requested: ({ params }, { words, time }) => ({
    title: words.kinds.approval.titles[params.subject_type] ?? "",
    line: fill(words.kinds.approval.line, { label: params.label, time }),
  }),
  alert: ({ params }, { words, time }) => ({
    title: fill(words.kinds.alert.title, { group: params.group_name }),
    line: fill(words.kinds.alert[params.direction], {
      kpi: params.kpi_name,
      limit: withUnit(params.limit, params.unit),
      time,
    }),
  }),
  report_sent: ({ params }, { words, time }) => ({
    title: words.kinds.reportSent.titles[params.report_kind] ?? "",
    line: fill(words.kinds.reportSent.line, {
      list: params.recipient_list_name,
      time,
    }),
  }),
  analysis_finished: ({ params }, { words, clock, time }) => ({
    title: words.kinds.analysisFinished.title,
    line: fill(words.kinds.analysisFinished.line, {
      day: dayLabel(params.day, clock),
      issues: issuesOf(params.issue_count, words.kinds.analysisFinished.issues),
      time,
    }),
  }),
  quarantine_held: ({ params }, { words, time }) => ({
    title: words.kinds.quarantineHeld.title,
    line: fill(words.kinds.quarantineHeld.line, {
      reason: words.holdReasons[params.reason] ?? "",
      time,
    }),
  }),
  service_alert: serviceAlert,
  reply_send_failed: ({ params }, { words, time }) => ({
    title: words.kinds.replySendFailed.title,
    line: fill(words.kinds.replySendFailed.line, {
      type: words.emailTypes[params.email_type] ?? "",
      attempts: params.attempts,
      time,
    }),
  }),
  report_not_built: ({ params }, { words, time }) => ({
    title: words.kinds.reportNotBuilt.title,
    line: fill(words.kinds.reportNotBuilt.line, {
      title: params.report_title,
      reason: words.kinds.reportNotBuilt.reasons[params.reason] ?? "",
      time,
    }),
  }),
  hand_over: ({ params }, { words, time }) => ({
    title: words.kinds.handOver.title,
    line: fill(words.kinds.handOver.line, {
      type: words.emailTypes[params.email_type] ?? "",
      time,
    }),
  }),
  audit_chain_broken: ({ params }, { words, time }) => ({
    title: words.kinds.auditChainBroken.title,
    line: fill(words.kinds.auditChainBroken.line, {
      seq: plain.format(params.broken_at_seq),
      time,
    }),
  }),
  admin_assigned: ({ params }, { words, time }) => ({
    title: words.kinds.adminAssigned.title,
    line: fill(words.kinds.adminAssigned.line, {
      person: params.person_name,
      workspace: params.workspace_name,
      time,
    }),
  }),
};

export function presentNotification(
  item: Notification,
  words: NotificationsWords,
  clock: ZoneClock,
): NotificationText {
  const time = notificationTime(item.created_at, clock, words);
  const context = { words, clock, time };
  const present = PRESENT[item.kind] as Present<typeof item.kind>;
  const text = present(item as never, context);
  if (item.subject_state === "gone" || item.target === null) {
    return { ...text, line: fill(words.gone, { time }) };
  }
  const decided = item.subject_state === "decided" ? words.decided : "";
  return { ...text, line: `${text.line}${decided}` };
}
// O3's kinds (§6.1), presentation only: each kind's title and line from its params, with " · Decided" and the gone line.
