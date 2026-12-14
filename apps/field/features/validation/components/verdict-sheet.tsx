import { ScrollView, Text } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { ListRow } from "@/components/list-row";
import { Sheet } from "@/components/sheet";

import { useValidationFormat } from "../hooks/use-validation-format";
import type { Verdict } from "../schemas/validation";
import { FieldResultRow } from "./field-result-row";
import { VerdictPill } from "./verdict-pill";

type VerdictSheetProps = {
  open: boolean;
  verdict: Verdict;
  onClose: () => void;
};

export function VerdictSheet({ open, verdict, onClose }: VerdictSheetProps) {
  const t = useTranslations("validation.sheet");
  const format = useValidationFormat();
  const { target, guards, decided_at } = verdict;
  const targetValue = target
    ? t("targetValue", {
        kpi: target.kpi_name,
        before: format.figure(target.before, target.unit, true),
        after: format.figure(target.after, target.unit, true),
        result: target.result,
      })
    : t("none");
  const guardsValue = guards
    ? t("guardsValue", { held: guards.held, worse: guards.worse_beyond })
    : t("none");
  const close = (
    <Button
      kind="secondary"
      size="lg"
      block
      label={t("close")}
      onPress={onClose}
    />
  );
  return (
    <Sheet
      open={open}
      title={t("title")}
      closeLabel={t("close")}
      onClose={onClose}
      actions={close}
    >
      <ScrollView className="shrink">
        <VerdictPill state={verdict.state} />
        <ListRow title={t("target")} value={targetValue} />
        <ListRow title={t("guards")} value={guardsValue} />
        <ListRow
          title={t("field")}
          value={verdict.field_joined ? t("joined") : t("notJoined")}
        />
        <ListRow
          title={t("judged")}
          value={decided_at ? format.fullDayTime(decided_at) : t("none")}
        />
        {verdict.field_result ? (
          <Text
            accessibilityRole="header"
            className="px-4 pt-3 text-card-heading text-text"
          >
            {t("fieldHeading")}
          </Text>
        ) : null}
        {verdict.field_result?.points.map((point) => (
          <FieldResultRow key={`${point.name}-${point.test}`} point={point} />
        ))}
        <Text className="px-4 pt-3 text-meta text-text-muted">
          {t("engineers")}
        </Text>
      </ScrollView>
    </Sheet>
  );
}
// K7's verdict sheet: the pill, the KPI it should improve, the guards, when it was judged and the API's field results per point.
