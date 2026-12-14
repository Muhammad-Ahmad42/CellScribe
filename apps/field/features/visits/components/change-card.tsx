import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { RuleRow } from "@/components/rule-row";

import { useVisitFormat } from "../hooks/use-visit-format";
import type { VisitChange } from "../schemas/visit";

type ChangeCardProps = { change: VisitChange };

export function ChangeCard({ change }: ChangeCardProps) {
  const t = useTranslations("visits.reason");
  const format = useVisitFormat();
  const at = (iso: string) => `${format.day(iso)} · ${format.time(iso)}`;
  const ref = change.ticket_ref ?? "";
  const validating = change.phase === "validation";
  const baseline = change.baseline;
  return (
    <Card title={t("change")}>
      <Text className="text-section-heading text-text">{change.summary}</Text>
      <Text className="text-secondary text-text-muted">
        {validating
          ? t("made", { ref, when: at(change.done_at) })
          : t("planned", { ref, when: at(change.done_at) })}
      </Text>
      {validating ? (
        <RuleRow
          label={t("baseline")}
          value={
            baseline
              ? t("baselineValue", {
                  when: at(baseline.recorded_at),
                  count: baseline.point_count,
                  name: baseline.by_name,
                })
              : t("baselineNone")
          }
        />
      ) : null}
      <Text className="text-body-mobile text-text">
        {!validating
          ? t("recordBaseline")
          : baseline
            ? t("sameTests", { count: baseline.point_count })
            : t("noBaselineLine")}
      </Text>
    </Card>
  );
}
// K3's change card: the change, its reference and time, the baseline it is checked against, and what to run.
