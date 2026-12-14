import { ChevronDown, ChevronUp } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Icon } from "@/components/icon";

import { useSessionFormat } from "../hooks/use-session-format";
import type { TestResult } from "../schemas/results";

export function ReplacedResults({ results }: { results: TestResult[] }) {
  const t = useTranslations("session");
  const format = useSessionFormat();
  const [open, setOpen] = useState(false);
  if (results.length === 0) return null;
  const valueOf = (row: TestResult) => {
    if (row.state === "done")
      return `${format.figure(row.kind, row.value) ?? "—"} ${format.unit(row.kind)}`;
    return row.state === "notRun"
      ? t("tests.notRun")
      : t(`tests.reasons.${row.stop_reason ?? "stopped_by_you"}`);
  };
  return (
    <View className="w-full gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        className="min-h-target-field flex-row items-center gap-2"
      >
        <Text className="flex-1 text-secondary font-semibold text-primary-text">
          {t("result.earlier", { count: results.length })}
        </Text>
        <Icon
          glyph={open ? ChevronUp : ChevronDown}
          className="text-primary-text"
        />
      </Pressable>
      {open
        ? results.map((row) => (
            <View key={row.id} className="flex-row items-center gap-3">
              <Text
                numberOfLines={2}
                className="flex-1 text-secondary text-text-muted"
              >{`${t(`tests.names.${row.kind}`)} · ${valueOf(row)}`}</Text>
              <Text className="shrink text-secondary text-text-muted">
                {t("result.replaced")}
              </Text>
            </View>
          ))
        : null}
    </View>
  );
}
// The earlier results of a point that was run again, behind a disclosure, in Mist and each marked "Replaced".
