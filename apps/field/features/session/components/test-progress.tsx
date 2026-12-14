import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { fillClass } from "../lib/progress";
import type { TestKind } from "../schemas/session";

type TestProgressProps = { kind: TestKind; elapsed: number; duration: number };

export function TestProgress({ kind, elapsed, duration }: TestProgressProps) {
  const t = useTranslations("session.tests");
  const spoken = t("progressSpoken", {
    test: t(`names.${kind}`),
    elapsed,
    duration,
  });
  return (
    <View className="w-full gap-1">
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={spoken}
        accessibilityValue={{
          min: 0,
          max: duration,
          now: elapsed,
          text: spoken,
        }}
        className="h-meter w-full overflow-hidden rounded-full bg-surface-3"
      >
        <View
          className={`h-meter rounded-full bg-primary ${fillClass(elapsed, duration)}`}
        />
      </View>
      {duration > 0 ? (
        <Text className="text-end text-secondary tabular-nums text-text-muted">
          {t("progress", { elapsed, duration })}
        </Text>
      ) : null}
    </View>
  );
}
// The running test's progress bar, stepping once a second with "{elapsed} of {duration} s" at its end, read as a progress bar.
