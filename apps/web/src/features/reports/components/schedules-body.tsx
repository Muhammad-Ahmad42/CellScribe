"use client";

import type { AccessWords } from "@/components/feedback/access-words";
import { fillTemplate, zoneOffset } from "@/lib/format";
import { useCan } from "@/lib/session";

import type { useSchedulesScreen } from "../hooks/use-schedules-screen";
import type { SchedulesWords } from "../lib/schedules-words";
import type { AlertRule, Schedule } from "../schemas/schedules-schema";
import { AlertRuleCard } from "./alert-rule-card";
import { ScheduleCard } from "./schedule-card";
import { SchedulesPanel } from "./schedules-panel";
import { SchedulesTabs } from "./schedules-tabs";

type SchedulesBodyProps = {
  workspaceId: string;
  words: SchedulesWords;
  access: AccessWords;
  screen: ReturnType<typeof useSchedulesScreen>;
};

const total = (data: { total: number } | null) => data?.total ?? null;

export function SchedulesBody({
  workspaceId,
  words,
  access,
  screen,
}: SchedulesBodyProps) {
  const { page, pause, create, zone, now } = screen;
  const canReports = useCan("reports.read");
  const hint = fillTemplate(words.zone, {
    zone,
    offset: zoneOffset(zone, now),
  });
  const common = { hint, create, access, loading: words.loading };
  const shared = (id: string) => ({
    ...{ workspaceId, words, zone, now, canReports },
    busy: pause.busy === id,
    waiting: pause.busy !== null && pause.busy !== id,
  });
  const scheduleCard = (item: Schedule) => (
    <ScheduleCard
      key={item.id}
      {...shared(item.id)}
      item={item}
      onEdit={() => screen.setEditing({ kind: "schedule", item })}
      onPause={(paused) => void pause.run({ kind: "schedule", item }, paused)}
    />
  );
  const ruleCard = (item: AlertRule) => (
    <AlertRuleCard
      key={item.id}
      {...shared(item.id)}
      item={item}
      onEdit={() => screen.setEditing({ kind: "rule", item })}
      onPause={(paused) => void pause.run({ kind: "rule", item }, paused)}
    />
  );
  const panel = (kind: "schedules" | "rules") => {
    const text = words[kind];
    const props = {
      ...common,
      listLabel: text.listLabel,
      errorTitle: text.error,
      emptyTitle: text.emptyTitle,
      emptyLine: text.emptyLine,
    };
    return kind === "schedules" ? (
      <SchedulesPanel<Schedule>
        {...props}
        view={page.schedules}
        render={scheduleCard}
      />
    ) : (
      <SchedulesPanel<AlertRule>
        {...props}
        view={page.rules}
        render={ruleCard}
      />
    );
  };
  return (
    <SchedulesTabs
      label={words.tabsLabel}
      tab={page.tab}
      onTab={page.setTab}
      parts={{
        schedules: {
          label: words.schedules.tab,
          total: total(page.schedules.resource.data),
          panel: panel("schedules"),
        },
        "alert-rules": {
          label: words.rules.tab,
          total: total(page.rules.resource.data),
          panel: panel("rules"),
        },
      }}
    />
  );
}
// J12's tabs and panels (J12 §4): the schedule cards and the alert rule cards, each with its pause and its drawer opener.
