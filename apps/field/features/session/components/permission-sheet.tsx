import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";

type PermissionSheetProps = {
  ask: "location" | "phoneState" | null;
  onAnswer: (accept: boolean) => void;
};

export function PermissionSheet({ ask, onAnswer }: PermissionSheetProps) {
  const t = useTranslations("session.asks");
  const location = ask === "location";
  const actions = (
    <>
      <Button
        kind="primary"
        size="lg"
        block
        label={t("continue")}
        onPress={() => onAnswer(true)}
      />
      <Button
        kind="secondary"
        size="lg"
        block
        label={location ? t("notNow") : t("skip")}
        onPress={() => onAnswer(false)}
      />
    </>
  );
  return (
    <Sheet
      open={ask !== null}
      title={location ? t("locationTitle") : t("phoneTitle")}
      closeLabel={location ? t("notNow") : t("skip")}
      onClose={() => onAnswer(false)}
      actions={actions}
    >
      <Text className="text-body-mobile text-text">
        {location ? t("locationBody") : t("phoneBody")}
      </Text>
    </Sheet>
  );
}
// The permission sheets K4 and K5 show before Android's own dialogs: precise location first, then phone state on phones that need it.
