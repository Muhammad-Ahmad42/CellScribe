import { useTranslations } from "use-intl";

import { Card } from "@/components/card";

import { useSessionFormat } from "../hooks/use-session-format";
import type { RouteRun } from "../store/test-run-store";
import { FactRow } from "./fact-row";

export function RouteCard({ route }: { route: RouteRun }) {
  const t = useTranslations("session.tests");
  const format = useSessionFormat();
  const far = format.distance(route.distance_m);
  const minutes =
    route.started_at && route.last_cycle_at
      ? Math.floor(
          (Date.parse(route.last_cycle_at) - Date.parse(route.started_at)) /
            60000,
        )
      : 0;
  return (
    <Card title={t("route")}>
      <FactRow label={t("distance")} value={`${far.value} ${far.unit}`} />
      <FactRow label={t("time")} value={t("minutes", { n: minutes })} />
      <FactRow label={t("cycles")} value={String(route.cycles)} />
      <FactRow
        label={t("lastCycle")}
        value={route.last_cycle_at ? format.time(route.last_cycle_at) : "—"}
      />
    </Card>
  );
}
// K5's route card in route mode: distance, time, cycles and the last cycle's time.
