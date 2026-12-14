import { Text, View } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { isDemoData } from "@/lib/config/app-config";

import {
  sessionVariants,
  usePickSessionVariant,
  useSessionVariant,
} from "../hooks/use-variant";

export function SessionFixtureMenu() {
  const t = useTranslations("session.common");
  const variant = useSessionVariant();
  const pick = usePickSessionVariant();
  if (!isDemoData || !__DEV__) return null;
  return (
    <View className="gap-2">
      <Text className="text-meta text-text-muted">{t("fixtures")}</Text>
      <View className="flex-row flex-wrap gap-2">
        {sessionVariants.map((name) => (
          <Button
            key={name}
            size="sm"
            kind={name === variant ? "primary" : "secondary"}
            label={name}
            onPress={() => pick(name)}
          />
        ))}
      </View>
    </View>
  );
}
// Development only: picks the session fixtures that the shared scenario menu cannot reach, on K4, K5 and K6.
