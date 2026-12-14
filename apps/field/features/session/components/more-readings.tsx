import { ChevronDown, ChevronUp } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Icon } from "@/components/icon";

import { useSessionFormat } from "../hooks/use-session-format";
import type { RadioReading, ServingField } from "../schemas/radio";

type Row = { label: string; field: ServingField; unit?: string };

function rowsFor(reading: RadioReading, label: (key: string) => string): Row[] {
  const nr = reading.rat === "nr" || reading.mode === "nsa";
  const base: Row[] = [
    {
      label: label(reading.rat === "lte" ? "arfcnLte" : "arfcnNr"),
      field: "arfcn",
    },
    { label: label("tac"), field: "tac" },
    { label: label("cellId"), field: "cell_id" },
  ];
  const csi: Row[] = nr
    ? [
        { label: label("csiRsrp"), field: "csi_rsrp", unit: "dBm" },
        { label: label("csiRsrq"), field: "csi_rsrq", unit: "dB" },
        { label: label("csiSinr"), field: "csi_sinr", unit: "dB" },
      ]
    : [];
  const lte: Row[] =
    reading.rat === "lte" ? [{ label: label("cqi"), field: "cqi" }] : [];
  return [
    ...base,
    ...csi,
    ...lte,
    { label: label("ta"), field: "timing_advance" },
  ];
}

export function MoreReadings({ reading }: { reading: RadioReading }) {
  const t = useTranslations("session");
  const format = useSessionFormat();
  const [open, setOpen] = useState(false);
  const serving = reading.serving;
  if (!serving) return null;
  const valueOf = (row: Row) => {
    const value = serving[row.field];
    if (typeof value !== "number")
      return t(`common.reasons.${reading.missing[row.field] ?? "notReported"}`);
    return row.unit ? `${format.signed(value)} ${row.unit}` : String(value);
  };
  return (
    <View className="w-full gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        className="min-h-target-field flex-row items-center gap-2"
      >
        <Text className="flex-1 text-body-mobile font-semibold text-primary-text">
          {t("radio.more")}
        </Text>
        <Icon
          glyph={open ? ChevronUp : ChevronDown}
          size="lg"
          className="text-primary-text"
        />
      </Pressable>
      {open
        ? rowsFor(reading, (key) => t(`radio.labels.${key}`)).map((row) => (
            <View key={row.field} className="flex-row items-center gap-3">
              <Text
                numberOfLines={2}
                className="flex-1 text-secondary text-text-muted"
              >
                {row.label}
              </Text>
              <Text
                numberOfLines={2}
                className="shrink text-secondary tabular-nums text-text"
              >
                {valueOf(row)}
              </Text>
            </View>
          ))
        : null}
    </View>
  );
}
// K4's "More readings": ARFCN, TAC and cell ID, the CSI values on NR, CQI on LTE and timing advance, each with a reason when missing.
