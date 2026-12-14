import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";

import type { ValidationPoint } from "../schemas/validation";
import { DistanceLine } from "./distance-line";
import { TestComparisonRow } from "./test-comparison-row";

export function PointComparisonCard({ point }: { point: ValidationPoint }) {
  const t = useTranslations("validation.points");
  return (
    <Card title={t("heading", { number: point.number })}>
      <DistanceLine point={point} />
      <View className="gap-1">
        {point.tests.map((comparison) => (
          <TestComparisonRow
            key={comparison.test}
            comparison={comparison}
            point={point.number}
          />
        ))}
      </View>
    </Card>
  );
}
// One card per baseline point: the distance from the baseline point, and each test's before and after values side by side.
