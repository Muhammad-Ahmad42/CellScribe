import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { Card } from "@/components/card";

import { useSessionFormat } from "../hooks/use-session-format";
import type { PointResult } from "../schemas/results";
import { TEST_ORDER } from "../schemas/session";
import { RadioAtMoment } from "./radio-at-moment";
import { ReplacedResults } from "./replaced-results";
import { ResultGrid } from "./result-grid";

type PointResultCardProps = {
  point: PointResult;
  ios: boolean;
  canRunAgain: boolean;
  onRunAgain: () => void;
};

export function PointResultCard({
  point,
  ios,
  canRunAgain,
  onRunAgain,
}: PointResultCardProps) {
  const t = useTranslations("session");
  const format = useSessionFormat();
  const current = point.results.filter((row) => !row.replaced);
  const earlier = point.results.filter((row) => row.replaced);
  const stopped = current.some((row) => row.state !== "done");
  const line = t("result.pointLine", {
    time: format.time(point.taken_at),
    accuracy: point.accuracy_m,
    distance: point.distance_m,
  });
  return (
    <View className="w-full pb-4">
      <Card>
        <Text
          accessibilityRole="header"
          className="text-section-heading text-text"
        >
          {t("tests.point", { k: point.number })}
        </Text>
        <Text className="text-secondary tabular-nums text-text-muted">
          {line}
        </Text>
        <ResultGrid tests={[...TEST_ORDER]} results={current} />
        <RadioAtMoment results={current} ios={ios} />
        {stopped && canRunAgain ? (
          <Button
            kind="tertiary"
            label={t("result.runAgainHere")}
            onPress={onRunAgain}
          />
        ) : null}
        <ReplacedResults results={earlier} />
      </Card>
    </View>
  );
}
// One point's results on K6: when and where it was taken, the four results, the radio at the same moment, a rerun and earlier results.
