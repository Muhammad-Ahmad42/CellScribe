import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Skeleton } from "@/components/skeleton";

const ROWS = [1, 2, 3];

export function TodaySkeleton() {
  const t = useTranslations("visits.today");
  return (
    <View
      accessible
      accessibilityLabel={t("loading")}
      accessibilityState={{ busy: true }}
      className="w-full"
    >
      {ROWS.map((row) => (
        <View
          key={row}
          className="min-h-target-field w-full flex-row items-center gap-3 px-4 py-3"
        >
          <Skeleton shape="h-6 w-12" />
          <View className="flex-1 gap-2">
            <Skeleton shape="h-4 w-1/2" />
            <Skeleton shape="h-3 w-3/4" />
          </View>
        </View>
      ))}
    </View>
  );
}
// K2's loading state: three skeleton rows in the row layout, marked busy.
