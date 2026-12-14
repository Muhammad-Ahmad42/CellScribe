import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useSyncFormat } from "../hooks/use-sync-format";
import { fillClass, type ProgressPhase } from "../lib/progress";

type UploadProgressProps = {
  phase: ProgressPhase;
};

export function UploadProgress({ phase }: UploadProgressProps) {
  const t = useTranslations("sync.progress");
  const { count } = useSyncFormat();
  const text = t(phase.kind, {
    sent: count(phase.sent),
    total: count(phase.total),
  });
  return (
    <View className="w-full gap-1">
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={text}
        accessibilityValue={{ min: 0, max: phase.total, now: phase.sent, text }}
        className="h-meter w-full overflow-hidden rounded-full bg-surface-3"
      >
        <View
          className={`h-meter rounded-full bg-primary ${fillClass(phase.sent, phase.total)}`}
        />
      </View>
      <Text numberOfLines={2} className="text-secondary text-text-muted">
        {text}
      </Text>
    </View>
  );
}
// The upload Progress of K8: a bar in token steps with its words, read as a progress bar with its exact counts.
