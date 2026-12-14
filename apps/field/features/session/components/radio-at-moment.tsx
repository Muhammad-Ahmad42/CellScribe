import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useSessionFormat } from "../hooks/use-session-format";
import type { TestResult } from "../schemas/results";

type RadioAtMomentProps = { results: TestResult[]; ios: boolean };

export function RadioAtMoment({ results, ios }: RadioAtMomentProps) {
  const t = useTranslations("session");
  const format = useSessionFormat();
  const done = results.filter((row) => row.state !== "notRun");
  const cells = new Set(
    done.map((row) =>
      row.radio ? `${row.radio.cell}${row.radio.handover_to ?? ""}` : "none",
    ),
  );
  const rows = cells.size <= 1 ? done.slice(0, 1) : done;
  const value = (n: number | null) => format.signed(n) ?? "—";
  return (
    <View className="w-full gap-2">
      <Text accessibilityRole="header" className="text-label text-text-muted">
        {t("result.radioHeading")}
      </Text>
      {rows.map((row) => {
        const radio = row.radio;
        if (ios || !radio) {
          return (
            <Text
              key={row.id}
              className="text-secondary text-text"
            >{`— · ${ios ? t("result.iosRadio") : t("result.noRadio")}`}</Text>
          );
        }
        const mode = t(`common.modes.${radio.mode}`);
        const cell =
          rows.length > 1
            ? t("result.testCellLine", {
                test: t(`tests.names.${row.kind}`),
                cell: radio.cell,
                mode,
              })
            : t("result.cellLine", { cell: radio.cell, mode });
        const spoken = t("result.radioSpoken", {
          cell: radio.cell,
          mode: t(`common.spokenModes.${radio.mode}`),
          rsrp: value(radio.rsrp).replace("−", "minus "),
          rsrq: value(radio.rsrq).replace("−", "minus "),
          sinr: value(radio.sinr).replace("−", "minus "),
        });
        return (
          <View
            key={row.id}
            accessible
            accessibilityLabel={spoken}
            className="gap-1"
          >
            <Text className="text-secondary font-semibold text-text">
              {cell}
            </Text>
            <Text className="text-secondary tabular-nums text-text">
              {t("result.radioLine", {
                rsrp: value(radio.rsrp),
                rsrq: value(radio.rsrq),
                sinr: value(radio.sinr),
              })}
            </Text>
            {radio.handover_to ? (
              <Text className="text-meta text-text-muted">
                {t("result.handover", {
                  from: radio.cell,
                  to: radio.handover_to,
                })}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
// "Radio at the same moment" on K6: one shared row when every test had the same serving cell, else one per test, with any handover.
