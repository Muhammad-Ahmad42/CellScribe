import { ScrollView, Text } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";

import {
  useLicences,
  useOpenLicence,
  useShowLicence,
} from "../hooks/use-settings";

export function LicenceSheet() {
  const t = useTranslations("common");
  const name = useOpenLicence();
  const licence = useLicences().find((entry) => entry.name === name);
  const show = useShowLicence();
  const close = () => show(null);
  return (
    <Sheet
      open={!!licence}
      title={licence?.name ?? ""}
      closeLabel={t("close")}
      onClose={close}
      actions={
        <Button
          kind="secondary"
          size="lg"
          block
          label={t("close")}
          onPress={close}
        />
      }
    >
      <ScrollView className="max-h-select-list">
        <Text className="text-body-mobile text-text">{licence?.text}</Text>
      </ScrollView>
    </Sheet>
  );
}
// The licence notice of one open-source part, in a plain Sheet with "Close".
