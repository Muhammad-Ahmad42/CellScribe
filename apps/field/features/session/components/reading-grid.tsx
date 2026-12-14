import { View } from "react-native";
import { useTranslations } from "use-intl";

import { useSessionFormat } from "../hooks/use-session-format";
import type { RadioReading } from "../schemas/radio";
import { ReadingCell } from "./reading-cell";

const FIELDS = [
  { key: "rsrp", unit: "dBm" },
  { key: "rsrq", unit: "dB" },
  { key: "sinr", unit: "dB" },
] as const;

type ReadingGridProps = {
  reading: RadioReading | null;
  recording: boolean;
  size?: "md" | "lg";
};

export function ReadingGrid({
  reading,
  recording,
  size = "lg",
}: ReadingGridProps) {
  const t = useTranslations("session");
  const format = useSessionFormat();
  const serving = reading?.serving ?? null;
  const noteFor = (key: (typeof FIELDS)[number]["key"]) => {
    if (!serving) return t("common.reasons.noSignal");
    const missing = reading?.missing[key];
    if (serving[key] === null)
      return t(`common.reasons.${missing ?? "notReported"}`);
    if (key === "sinr" && reading?.rat === "lte") return t("radio.sinrLte");
    return recording ? null : t("common.notRecorded");
  };
  return (
    <View className="w-full flex-row flex-wrap gap-4">
      {FIELDS.map(({ key, unit }) => (
        <ReadingCell
          key={key}
          label={t(`radio.labels.${key}`)}
          value={format.signed(serving?.[key] ?? null)}
          unit={unit}
          note={noteFor(key)}
          size={size}
        />
      ))}
    </View>
  );
}
// RSRP, RSRQ and SINR side by side, wrapping one per row when the font grows, each with its unit and any reason it is missing.
