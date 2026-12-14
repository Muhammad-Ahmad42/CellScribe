import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";

import { useSessionFormat } from "../hooks/use-session-format";
import type { SessionResult } from "../schemas/results";
import { FactRow } from "./fact-row";

export function SessionSummary({ result }: { result: SessionResult }) {
  const t = useTranslations("session.result.summary");
  const tc = useTranslations("session.common");
  const tf = useTranslations("session.facts");
  const format = useSessionFormat();
  const session = result.session;
  const to = format.time(session.stopped_at ?? new Date().toISOString());
  return (
    <Card>
      <FactRow
        label={t("visit")}
        value={t("visitValue", { site: result.site_code })}
      />
      <FactRow
        label={t("plan")}
        value={t("planValue", {
          plan: result.plan_name,
          n: result.point_count,
        })}
      />
      <FactRow
        label={t("recorded")}
        value={t("recordedValue", {
          from: format.time(session.started_at),
          to,
        })}
      />
      <FactRow
        label={t("phone")}
        value={tf("phoneValue", {
          model: result.phone.model,
          version: result.phone.os_version,
        })}
      />
      {result.server_name ? (
        <FactRow label={t("server")} value={result.server_name} />
      ) : null}
      <FactRow
        label={t("battery")}
        value={t("batteryValue", { n: result.battery_used_pct })}
      />
      <Text className="text-meta text-text-muted">
        {tc("times", { zone: format.zone })}
      </Text>
    </Card>
  );
}
// K6's summary: the visit, plan, recording times, phone, speed-test server and battery used, with the zone the times are in.
