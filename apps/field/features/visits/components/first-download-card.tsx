import { CircleCheck, CircleX, Clock } from "lucide-react-native";
import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { Icon, type Glyph } from "@/components/icon";

import {
  DOWNLOAD_STEPS,
  type DownloadStep,
  type StepState,
} from "../schemas/visit";

const MARK: Record<StepState, { glyph: Glyph; tone: string }> = {
  waiting: { glyph: Clock, tone: "text-text-muted" },
  done: { glyph: CircleCheck, tone: "text-success" },
  failed: { glyph: CircleX, tone: "text-critical" },
};

type FirstDownloadCardProps = { steps: Record<DownloadStep, StepState> };

export function FirstDownloadCard({ steps }: FirstDownloadCardProps) {
  const t = useTranslations("visits.download");
  return (
    <Card title={t("title")}>
      <View accessibilityRole="list" className="gap-timeline">
        {DOWNLOAD_STEPS.map((step) => (
          <View
            key={step}
            accessible
            accessibilityLabel={`${t(step)}, ${t(steps[step])}`}
            className="min-h-target-field flex-row items-center gap-3"
          >
            <Icon
              glyph={MARK[steps[step]].glyph}
              size="lg"
              className={MARK[steps[step]].tone}
            />
            <Text
              numberOfLines={2}
              className="flex-1 text-body-mobile text-text"
            >
              {t(step)}
            </Text>
            <Text
              numberOfLines={1}
              className="shrink text-secondary text-text-muted"
            >
              {t(steps[step])}
            </Text>
          </View>
        ))}
      </View>
      <Text className="text-secondary text-text-muted">{t("keepOpen")}</Text>
    </Card>
  );
}
// K2's first-download card: the real steps (visits, test plans, cells) each waiting, done or failed, as a short timeline.
