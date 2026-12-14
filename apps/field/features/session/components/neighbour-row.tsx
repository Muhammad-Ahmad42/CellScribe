import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { useSessionFormat } from "../hooks/use-session-format";
import type { Neighbour } from "../schemas/radio";

function spoken(value: number | null, unit: string): string {
  return value === null
    ? "—"
    : `${value < 0 ? "minus " : ""}${Math.abs(value)} ${unit}`;
}

export function NeighbourRow({ neighbour }: { neighbour: Neighbour }) {
  const t = useTranslations("session");
  const format = useSessionFormat();
  const name = neighbour.name ?? t("radio.pciShort", { pci: neighbour.pci });
  const label = t("radio.neighbourSpoken", {
    name,
    pci: neighbour.pci,
    rsrp: spoken(neighbour.rsrp, t("common.spokenUnits.dBm")),
    rsrq: spoken(neighbour.rsrq, t("common.spokenUnits.dB")),
  });
  return (
    <View
      accessible
      accessibilityLabel={label}
      className="min-h-target-field w-full flex-row items-center gap-3 border-b border-border bg-surface-1 px-4 py-2"
    >
      <View className="flex-1 gap-1">
        <Text
          numberOfLines={1}
          className="text-body-mobile font-semibold text-text"
        >
          {name}
        </Text>
        <Text numberOfLines={1} className="text-secondary text-text-muted">
          {neighbour.band}
        </Text>
      </View>
      <View className="shrink items-end gap-1">
        <Text
          numberOfLines={1}
          className="text-body-mobile tabular-nums text-text"
        >{`${format.signed(neighbour.rsrp) ?? "—"} dBm`}</Text>
        <Text
          numberOfLines={1}
          className="text-secondary tabular-nums text-text-muted"
        >{`${format.signed(neighbour.rsrq) ?? "—"} dB`}</Text>
      </View>
    </View>
  );
}
// One neighbour cell on K4: its name or PCI, its band, and RSRP and RSRQ end-aligned with their units.
