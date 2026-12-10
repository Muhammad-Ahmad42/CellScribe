import type { components } from "@cellscribe/contracts";

import type { Count } from "@/lib/counts";

import type { Notification } from "../schemas/notification-schema";
import {
  analysisFinished,
  chainBroken,
  emailHeld,
  NORTH_ID,
  noteWaiting,
  replyArrived,
  reportSent,
  serviceAlerts,
} from "./notification-items";

type HoldReason = components["schemas"]["HoldReason"];
type EmailType = components["schemas"]["EmailType"];

const ws = { workspaceId: NORTH_ID };
const READ_AT = "2026-11-18T05:30:00Z";
const idOf = (n: number) =>
  `019a8e00-0000-7000-8000-${String(n).padStart(12, "0")}`;
const utc = (time: string, day = "2026-11-18") => `${day}T${time}:00Z`;
const readAll = (items: Notification[]) =>
  items.map((item) => ({ ...item, read_at: item.read_at ?? READ_AT }));
const unreadAfter = (items: Notification[], time: string) =>
  items.map((item) => ({
    ...item,
    read_at: item.created_at > time ? null : READ_AT,
  }));

function handOver(n: number, time: string, type: EmailType): Notification {
  return {
    id: idOf(n),
    kind: "hand_over",
    created_at: utc(time),
    read_at: null,
    target: {
      nav_id: "emailAgent.emailRun",
      params: { ...ws, emailId: idOf(n + 100) },
    },
    subject_state: "open",
    params: { email_type: type },
  };
}

function held(n: number, time: string, reason: HoldReason): Notification {
  return {
    id: idOf(n),
    kind: "quarantine_held",
    created_at: utc(time),
    read_at: null,
    subject_state: "open",
    target: {
      nav_id: "emailAgent.quarantine",
      params: ws,
      query: { email: idOf(n + 100) },
    },
    params: { reason },
  };
}

const kpiAlert: Notification = {
  id: idOf(20),
  kind: "alert",
  created_at: utc("03:45"),
  read_at: null,
  target: { nav_id: "analyses.results", params: { ...ws, runId: idOf(120) } },
  subject_state: "open",
  params: {
    group_name: "North cluster",
    kpi_name: "PSCell change success",
    direction: "below",
    limit: 70,
    unit: "%",
  },
};

const HELD: readonly [string, HoldReason][] = [
  ["05:22", "sender_not_allowed"],
  ["05:03", "infected"],
  ["04:48", "authentication_failed"],
  ["04:20", "too_large"],
  ["04:02", "type_not_allowed"],
  ["03:40", "archive_limits"],
  ["03:12", "sender_not_allowed"],
  ["03:05", "unknown_type"],
];

const adminItems: Notification[] = [
  handOver(1, "05:15", "change_completed"),
  handOver(2, "05:06", "alarm_notice"),
  handOver(3, "04:05", "management_request"),
  ...HELD.map(([time, reason], index) => held(10 + index, time, reason)),
  kpiAlert,
  reportSent,
  analysisFinished,
].toSorted((a, b) => b.created_at.localeCompare(a.created_at));

function longList(): Notification[] {
  return Array.from({ length: 45 }, (_, index) => {
    const minutes = 5 * 60 + 30 - index * 37;
    const day = minutes < 0 ? "2026-11-17" : "2026-11-18";
    const at = (minutes + 24 * 60) % (24 * 60);
    const time = `${String(Math.floor(at / 60)).padStart(2, "0")}:${String(at % 60).padStart(2, "0")}`;
    const base = index % 2 === 0 ? reportSent : analysisFinished;
    return {
      ...base,
      id: idOf(200 + index),
      created_at: utc(time, day),
      read_at: index < 3 ? null : READ_AT,
    };
  });
}

const board = [noteWaiting, emailHeld, reportSent, analysisFinished];
const unreadFirst = (items: Notification[]) =>
  items.toSorted(
    (a, b) =>
      Number(a.read_at !== null) - Number(b.read_at !== null) ||
      b.created_at.localeCompare(a.created_at),
  );

export const notificationListFixtures = {
  board,
  allRead: readAll(board),
  empty: [],
  decided: [
    { ...noteWaiting, subject_state: "decided" },
    emailHeld,
    reportSent,
    analysisFinished,
  ],
  gone: [
    noteWaiting,
    { ...emailHeld, target: null, subject_state: "gone" },
    reportSent,
    analysisFinished,
  ],
  workspaceAdmin: unreadFirst(unreadAfter(adminItems, utc("04:00"))),
  serviceAlerts: unreadFirst([...serviceAlerts, ...readAll(board)]),
  chainBroken: unreadFirst([chainBroken, ...readAll(board)]),
  long: unreadFirst(longList()),
  arrived: unreadFirst([replyArrived, ...board]),
} satisfies Record<string, Notification[]>;

export const readAllAccepted: Count = { count: 2 };

export type NotificationListFixture = keyof typeof notificationListFixtures;
// O3's list fixtures (§6.2): the board, admin, service alerts, broken chain, decided, gone, all read, empty, 45 long, a live arrival.
