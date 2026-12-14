import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { RuleRow } from "@/components/rule-row";

import type { Visit } from "../schemas/visit";

type TestPlanCardProps = { visit: Visit };

export function TestPlanCard({ visit }: TestPlanCardProps) {
  const t = useTranslations("visits.plan");
  const plan = visit.plan;
  if (!plan) return null;
  const names = plan.tests.map((test) => t(test)).join(", ");
  const tests = names.charAt(0).toUpperCase() + names.slice(1);
  const count = plan.points.length;
  const where =
    plan.mode === "route"
      ? t("alongRoute")
      : visit.change?.phase === "validation" && visit.change.baseline
        ? t("baselinePoints", { count })
        : t("points", { count });
  return (
    <Card title={t("title")}>
      <Text className="text-body-mobile text-text">{plan.name}</Text>
      <RuleRow label={t("tests")} value={tests} />
      <RuleRow label={t("where")} value={where} />
    </Card>
  );
}
// K3's test plan card: the plan's name, its tests and where they run (points, the baseline's points or a route).
