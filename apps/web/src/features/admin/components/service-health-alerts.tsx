"use client";

import { useState } from "react";

import { alertText } from "../lib/service-health-alerts";
import type { Clock } from "../lib/service-health-text";
import type { ServiceHealthWords } from "../lib/service-health-words";
import type { HealthAlert } from "../schemas/service-health-schema";
import { ServiceHealthAlertBanner } from "./service-health-alert-banner";

type ServiceHealthAlertsProps = {
  workspaceId: string;
  alerts: HealthAlert[];
  clock: Clock;
  words: ServiceHealthWords;
};

const ordered = (alerts: HealthAlert[]) => [
  ...alerts.filter((each) => each.severity === "critical"),
  ...alerts.filter((each) => each.severity !== "critical"),
];

export function ServiceHealthAlerts(props: ServiceHealthAlertsProps) {
  const { workspaceId, alerts, clock, words } = props;
  const [first] = useState(() => new Set(alerts.map((each) => each.kind)));
  if (alerts.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      {ordered(alerts).map((alert) => (
        <ServiceHealthAlertBanner
          key={alert.kind}
          workspaceId={workspaceId}
          text={alertText(alert, clock, words)}
          critical={alert.severity === "critical"}
          announce={!first.has(alert.kind)}
        />
      ))}
    </div>
  );
}
// J21's banner slot (J21 §8): one banner per active alert, critical first, then warnings in the API's order.
