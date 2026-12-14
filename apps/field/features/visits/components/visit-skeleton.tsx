import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Skeleton } from "@/components/skeleton";

export function VisitSkeleton() {
  const t = useTranslations("visits.visit");
  return (
    <View
      accessible
      accessibilityLabel={t("loading")}
      accessibilityState={{ busy: true }}
      className="w-full gap-4"
    >
      <Skeleton shape="h-8 w-3/4" />
      <Skeleton shape="h-4 w-1/2" />
      <Skeleton shape="aspect-video w-full" />
      <Skeleton shape="h-12 w-full" />
      <Skeleton shape="h-12 w-full" />
    </View>
  );
}
// K3's loading state: two header lines, the map block and two cards as skeletons, marked busy.
