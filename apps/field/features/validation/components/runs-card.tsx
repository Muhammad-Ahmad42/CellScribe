import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { ListRow } from "@/components/list-row";

import { useValidationFormat } from "../hooks/use-validation-format";
import type { Validation, ValidationRun } from "../schemas/validation";

type RunsCardProps = {
  data: Validation;
  onOpenRun: (run: ValidationRun) => void;
};

function useRunValue(run: ValidationRun | null): string {
  const t = useTranslations("validation.runs");
  const format = useValidationFormat();
  if (!run) return t("notRun");
  const day = format.day(run.started_at);
  const start = format.time(run.started_at);
  if (run.state === "recording" || !run.ended_at) {
    return t("recordingValue", { day, start });
  }
  const state = run.synced_at
    ? t("synced", { time: format.time(run.synced_at) })
    : t("saved");
  return t("yourRunValue", {
    day,
    start,
    end: format.time(run.ended_at),
    state,
  });
}

export function RunsCard({ data, onOpenRun }: RunsCardProps) {
  const t = useTranslations("validation.runs");
  const format = useValidationFormat();
  const { baseline, run } = data;
  const baselineValue = baseline
    ? t("baselineValue", {
        when: format.fullDayTime(baseline.recorded_at),
        by: baseline.by_name,
        model: baseline.phone.model,
        os: baseline.phone.os,
      })
    : t("noBaseline");
  const runValue = useRunValue(run);
  const server = run?.server ?? baseline?.server;
  return (
    <Card title={t("heading")} flush>
      <View>
        <ListRow title={t("baseline")} value={baselineValue} />
        <ListRow
          title={t("yourRun")}
          value={runValue}
          onPress={run ? () => onOpenRun(run) : undefined}
          accessibilityHint={run ? t("openHint") : undefined}
        />
        {server ? <ListRow title={t("server")} value={server} /> : null}
      </View>
    </Card>
  );
}
// K7's runs card: the baseline (when, by whom, on which phone), your run and its sync state, and the speed-test server.
