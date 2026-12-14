import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";

import { FactRow } from "./fact-row";

import { useSessionFormat } from "../hooks/use-session-format";
import { samplingFor } from "../lib/sampling-policy";
import type { VisitContext } from "../schemas/session";

type SessionFactsProps = { context: VisitContext; kind: "radio" | "run" };

export function SessionFacts({ context, kind }: SessionFactsProps) {
  const t = useTranslations("session.facts");
  const tc = useTranslations("session.common");
  const format = useSessionFormat();
  const environment = context.environment;
  const session = context.session;
  const sampling = samplingFor(environment);
  const since = format.time(session?.started_at ?? new Date().toISOString());
  const battery = t("batteryValue", {
    now: environment.battery_pct,
    used: environment.battery_start_pct - environment.battery_pct,
    time: since,
  });
  const radio = kind === "radio";
  return (
    <Card title={radio ? t("heading") : undefined}>
      {radio ? (
        <FactRow
          label={t("location")}
          value={t("locationValue", { n: environment.accuracy_m })}
        />
      ) : null}
      {radio ? (
        <FactRow
          label={t("sampling")}
          value={t("samplingValue", {
            n: sampling.interval_s,
            reason: t(`samplingReasons.${sampling.reason}`),
          })}
        />
      ) : null}
      {!radio && environment.server ? (
        <FactRow label={t("server")} value={environment.server.name} />
      ) : null}
      <FactRow label={t("battery")} value={battery} />
      {radio ? (
        <FactRow
          label={t("recorded")}
          value={t("recordedValue", {
            samples: session?.samples ?? 0,
            points: session?.marked ?? 0,
          })}
        />
      ) : null}
      {radio ? (
        <FactRow
          label={t("phone")}
          value={t("phoneValue", {
            model: environment.phone.model,
            version: environment.phone.os_version,
          })}
        />
      ) : null}
      {radio && !environment.notifications ? (
        <Text className="text-secondary text-text-muted">
          {t("notificationsOff")}
        </Text>
      ) : null}
      {radio && environment.connection === "offline" ? (
        <Text className="text-secondary text-text-muted">{t("offline")}</Text>
      ) : null}
      <Text className="text-meta text-text-muted">
        {tc("times", { zone: format.zone })}
      </Text>
    </Card>
  );
}
// "This session" on K4 (location, sampling, battery, recorded, phone) and K5's facts (server, battery), with the offline line.
