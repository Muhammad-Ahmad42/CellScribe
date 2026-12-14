import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useSessionFormat } from "../hooks/use-session-format";
import type { TestResult } from "../schemas/results";
import type { TestKind } from "../schemas/session";

type ScriptRowProps = {
  kind: TestKind;
  result: TestResult | null;
  running: boolean;
};

export function ScriptRow({ kind, result, running }: ScriptRowProps) {
  const t = useTranslations("session.tests");
  const format = useSessionFormat();
  const value = (() => {
    if (running) return t("runningRow");
    if (!result) return t("waiting");
    if (result.state === "notRun") return t("notRun");
    if (result.state === "stopped")
      return t(`reasons.${result.stop_reason ?? "stopped_by_you"}`);
    const figure = format.figure(kind, result.value) ?? "—";
    if (kind === "latency")
      return t("latencyValue", {
        value: figure,
        jitter: result.jitter_ms ?? 0,
      });
    return `${figure} ${format.unit(kind)}`;
  })();
  const saved = result?.state === "done" ? t("savedOnPhone") : null;
  return (
    <View
      accessible
      accessibilityLabel={[t(`names.${kind}`), value, saved]
        .filter(Boolean)
        .join(", ")}
      className="min-h-target-field w-full flex-row items-center gap-3 py-2"
    >
      <Text
        numberOfLines={2}
        className="flex-1 text-body-mobile font-semibold text-text"
      >
        {t(`names.${kind}`)}
      </Text>
      <View className="shrink items-end gap-1">
        <Text
          numberOfLines={2}
          className="text-end text-body-mobile tabular-nums text-text"
        >
          {value}
        </Text>
        {saved ? (
          <Text numberOfLines={1} className="text-secondary text-text-muted">
            {saved}
          </Text>
        ) : null}
      </View>
    </View>
  );
}
// One test of K5's script: its name, its figure or state at the end, and "Saved on the phone" once done.
