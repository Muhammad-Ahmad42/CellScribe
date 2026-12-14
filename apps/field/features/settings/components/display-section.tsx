import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { SegmentedControl } from "@/components/segmented-control";
import { useSetTheme, useTheme } from "@/lib/theme/theme-store";

import { useDistance, useSetDistance } from "../hooks/use-settings";
import type { DistanceUnit } from "../schemas/settings";
import { SettingRow } from "./setting-row";

type DisplaySectionProps = { onSaveFailed: () => void };

export function DisplaySection({ onSaveFailed }: DisplaySectionProps) {
  const t = useTranslations("settings.display");
  const theme = useTheme();
  const setTheme = useSetTheme();
  const distance = useDistance();
  const setDistance = useSetDistance();
  const changeDistance = async (next: DistanceUnit) => {
    if (!(await setDistance(next))) onSaveFailed();
  };
  return (
    <Card title={t("title")} flush>
      <SettingRow label={t("theme")} help={t("themeHelp")} stacked>
        <SegmentedControl
          label={t("theme")}
          value={theme}
          onChange={setTheme}
          options={[
            { value: "daylight", label: t("light") },
            { value: "midnight", label: t("dark") },
          ]}
        />
      </SettingRow>
      <SettingRow label={t("distance")} help={t("distanceHelp")} stacked>
        <SegmentedControl
          label={t("distance")}
          value={distance}
          onChange={(next) => void changeDistance(next)}
          options={[
            { value: "metric", label: t("metric") },
            { value: "imperial", label: t("imperial") },
          ]}
        />
      </SettingRow>
    </Card>
  );
}
// K9's Display section: the theme (Light or Dark, applied at once) and the distance unit.
