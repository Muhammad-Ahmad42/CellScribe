import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Skeleton } from "@/components/skeleton";

export function SyncSkeleton() {
  const t = useTranslations("sync");
  return (
    <View
      accessible
      accessibilityLabel={t("loading")}
      accessibilityState={{ busy: true }}
      className="w-full gap-4"
    >
      <Skeleton shape="h-summary-card-min w-full" />
      <Skeleton shape="h-bar w-full" />
      <Skeleton shape="h-bar w-full" />
    </View>
  );
}
// K8's loading state: skeletons of the summary card and two rows, marked busy.
