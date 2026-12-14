import { View } from "react-native";
import { useTranslations } from "use-intl";

import { Card } from "@/components/card";
import { Skeleton } from "@/components/skeleton";

export function ValidationSkeleton() {
  const t = useTranslations("validation");
  return (
    <View
      accessible
      accessibilityLabel={t("loading")}
      accessibilityState={{ busy: true }}
      className="w-full gap-6"
    >
      <Skeleton shape="h-control-lg w-2/3" />
      {[0, 1].map((key) => (
        <Card key={key}>
          <Skeleton shape="h-pill w-1/3" />
          <Skeleton shape="h-control w-full" />
          <Skeleton shape="h-control w-5/6" />
        </Card>
      ))}
    </View>
  );
}
// K7 loading: grey blocks for the header, the verdict card and one point card; from the kit's Skeleton.
