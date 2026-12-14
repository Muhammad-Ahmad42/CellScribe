import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Reading } from "@/components/reading";

import { useSessionFormat } from "../hooks/use-session-format";
import type { TestResult } from "../schemas/results";
import type { TestKind } from "../schemas/session";

type ResultGridProps = { tests: TestKind[]; results: TestResult[] };

export function ResultGrid({ tests, results }: ResultGridProps) {
  const t = useTranslations("session");
  const format = useSessionFormat();
  const noteFor = (result: TestResult | undefined) => {
    if (!result || result.state === "notRun") return t("tests.notRun");
    if (result.state === "stopped") {
      if (result.stop_reason === "signal_lost")
        return t("result.lostAt", {
          time: format.timeWithSeconds(result.ended_at),
        });
      return t(`tests.reasons.${result.stop_reason ?? "stopped_by_you"}`);
    }
    return result.kind === "latency" && result.jitter_ms !== null
      ? t("result.jitter", { n: Math.round(result.jitter_ms) })
      : null;
  };
  return (
    <View className="w-full flex-row flex-wrap gap-4">
      {tests.map((kind) => {
        const result = results.find((row) => row.kind === kind);
        const value =
          result?.state === "done" ? format.figure(kind, result.value) : null;
        const name = t(`tests.names.${kind}`);
        const note = noteFor(result);
        const spoken = value
          ? `${t("result.resultSpoken", { test: name, value, unit: t(`common.spokenUnits.${format.unit(kind)}`) })}${note ? `, ${note}` : ""}`
          : t("result.missingSpoken", { test: name, reason: note ?? "" });
        return (
          <View
            key={kind}
            accessible
            accessibilityLabel={spoken}
            className="basis-5/12 grow gap-1"
          >
            <Reading
              label={name}
              value={value}
              unit={format.unit(kind)}
              missingLabel={"—"}
              size="md"
            />
            {note ? (
              <Text numberOfLines={2} className="text-meta text-text-muted">
                {note}
              </Text>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}
// K6's results for one point, two by two: each figure with its unit, latency's jitter, and a dash with its reason if missing.
