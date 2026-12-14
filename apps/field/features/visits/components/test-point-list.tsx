import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";
import { RankBadge } from "@/components/rank-badge";

import { useVisitFormat } from "../hooks/use-visit-format";
import type { Visit } from "../schemas/visit";

type TestPointListProps = { visit: Visit };

export function TestPointList({ visit }: TestPointListProps) {
  const t = useTranslations("visits.points");
  const format = useVisitFormat();
  const plan = visit.plan;
  if (!plan) {
    return (
      <Card title={t("title")}>
        <Text className="text-secondary text-text-muted">{t("withPlan")}</Text>
      </Card>
    );
  }
  if (plan.mode === "route") {
    const km = ((plan.route_length_m ?? 0) / 1000).toFixed(1);
    return (
      <Card title={t("route")} flush>
        <ListRow title={t("routeRow", { km })} meta={t("routeMeta")} />
      </Card>
    );
  }
  return (
    <Card title={t("title")} flush>
      {plan.points.map((point) => {
        const state = point.tested_at
          ? t("tested", { time: format.time(point.tested_at) })
          : t("notTested");
        return (
          <ListRow
            key={point.id}
            title={point.label}
            meta={state}
            leading={<RankBadge value={point.number} />}
            accessibilityLabel={`${point.label}, ${state.toLowerCase()}`}
          />
        );
      })}
    </Card>
  );
}
// K3's test points: one row per point with its number and state, a route as one row, or the line that the plan is still to come.
