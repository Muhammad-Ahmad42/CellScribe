import { describe, expect, it } from "vitest";

import { messagesOf } from "@/components/overlays/message-test-kit";
import { clockFixtures } from "@/lib/mock/clock.fixtures";

import { chainBroken, serviceAlerts } from "../mocks/notification-items";
import { notificationListFixtures } from "../mocks/notification-list.fixtures";
import type { Notification } from "../schemas/notification-schema";
import { presentNotification } from "./notification-kinds";
import { notificationTime, zoneOffset } from "./notification-time";
import { notificationsWords } from "./notification-words";

const words = notificationsWords(
  messagesOf("account"),
  messagesOf("common"),
  messagesOf("states"),
  messagesOf("shell"),
);
const clock = {
  zone: "Asia/Riyadh",
  now: Date.parse(clockFixtures.referenceMorning),
};
const text = (item: Notification) => presentNotification(item, words, clock);
const [note, held, report, run] = notificationListFixtures.board;

describe("O3 · times and kinds", () => {
  it("O3 formats times in the workspace zone", () => {
    expect(notificationTime("2026-11-18T03:41:00Z", clock, words)).toBe(
      "06:41",
    );
    expect(notificationTime("2026-11-17T15:05:00Z", clock, words)).toBe(
      "Yesterday · 18:05",
    );
    expect(notificationTime("2026-11-16T04:00:00Z", clock, words)).toBe(
      "16 Nov · 07:00",
    );
    expect(notificationTime("2025-11-16T04:00:00Z", clock, words)).toBe(
      "16 Nov 2025 · 07:00",
    );
    expect(zoneOffset(clock)).toBe("UTC+03:00");
  });

  it("O3 shows the board's four titles and lines", () => {
    expect([note, held, report, run].map((item) => text(item!))).toEqual([
      { title: "A note waits for you", line: "NR_0412_2 · 06:41" },
      {
        title: "An email was held in quarantine",
        line: "Sender not on the allowlist · 06:12",
      },
      { title: "Daily report sent", line: "Optimisation team · 07:00" },
      { title: "Analysis finished", line: "17 Nov · 31 issues · 06:38" },
    ]);
  });

  it("O3 words the admin kinds", () => {
    const admin = notificationListFixtures.workspaceAdmin.map(text);
    expect(admin).toContainEqual({
      title: "An email was handed to a person",
      line: "Change completed · 08:15",
    });
    expect(admin).toContainEqual({
      title: "KPI alert · North cluster",
      line: "PSCell change success below 70% · 06:45",
    });
    expect(text(chainBroken)).toEqual({
      title: "The audit chain is broken",
      line: "At event 48,117 · Yesterday · 18:05",
    });
  });

  it("O3 words the service alerts", () => {
    const lines = serviceAlerts.map((each) => text(each).line);
    expect(lines.map((line) => line.replace(/\s/g, " "))).toEqual([
      "Usual time 07:00 · 07:15",
      "17 Nov · 74 of 100 · 06:40",
      "USD 5.62 of USD 5.00 · 06:20",
    ]);
  });

  it("O3 words a failed reply and a report not built", () => {
    const base = { ...note!, read_at: null };
    const failed: Notification = {
      ...base,
      kind: "reply_send_failed",
      params: { email_type: "kpi_report", attempts: 3 },
    };
    const notBuilt: Notification = {
      ...base,
      kind: "report_not_built",
      params: {
        report_title: "Daily KPI report · 9 Nov",
        reason: "no_analysis",
      },
    };
    expect(text(failed).line).toBe(
      "Scheduled KPI report · tried 3 times · 06:41",
    );
    expect(text(notBuilt)).toEqual({
      title: "A report couldn't be built",
      line: "Daily KPI report · 9 Nov · nothing was sent · 06:41, no analysis for its day",
    });
  });

  it("O3 marks a decided approval and an item that is gone", () => {
    const [decided] = notificationListFixtures.decided;
    expect(text(decided!).line).toBe("NR_0412_2 · 06:41 · Decided");
    const gone = notificationListFixtures.gone[1]!;
    expect(text(gone)).toEqual({
      title: "An email was held in quarantine",
      line: "No longer available · 06:12",
    });
  });
});
// Tests O3's words: times in the zone, the board's lines, the admin kinds, service alerts, failures, decided and gone.
