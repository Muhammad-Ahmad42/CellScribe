import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useValidationFormat } from "../hooks/use-validation-format";
import type { TestComparison } from "../schemas/validation";

type TestComparisonRowProps = { comparison: TestComparison; point: number };

export function TestComparisonRow({
  comparison,
  point,
}: TestComparisonRowProps) {
  const t = useTranslations("validation.points");
  const format = useValidationFormat();
  const { before, after, unit } = comparison;
  const name = t(`tests.${comparison.test}`);
  const shown = (value: number | null, missing: string) =>
    value === null ? missing : format.figure(value, unit);
  const spoken = (value: number | null, missing: string) =>
    value === null ? missing : format.spokenFigure(value, unit);
  const label = t("spoken", {
    test: name,
    number: point,
    before: spoken(before, t("spokenNoBaseline")),
    after: spoken(after, t("spokenNotRun")),
  });
  return (
    <View
      accessible
      accessibilityLabel={label}
      className="min-h-target-field flex-row flex-wrap items-center gap-3"
    >
      <Text numberOfLines={2} className="flex-1 text-body-mobile text-text">
        {name}
      </Text>
      <View className="shrink items-end gap-1">
        <Text
          numberOfLines={1}
          className="text-body-mobile tabular-nums text-text-muted"
        >
          {t("before", { value: shown(before, t("noBaseline")) })}
        </Text>
        <Text
          numberOfLines={1}
          className="text-body-mobile font-semibold tabular-nums text-text"
        >
          {t("after", { value: shown(after, t("notRun")) })}
        </Text>
      </View>
    </View>
  );
}
// One test at one point: its name at the start, "Before" and "After" end-aligned on two lines, tabular, with units and no difference.
