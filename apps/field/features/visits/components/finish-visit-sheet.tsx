import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";

import type { VisitPoint } from "../schemas/visit";

type FinishVisitSheetProps = {
  open: boolean;
  untested: VisitPoint[];
  onKeepTesting: () => void;
  onFinish: () => void;
};

export function FinishVisitSheet({
  open,
  untested,
  onKeepTesting,
  onFinish,
}: FinishVisitSheetProps) {
  const t = useTranslations("visits");
  const labels = untested.map((point) => point.label).join(", ");
  return (
    <Sheet
      open={open}
      title={t("finishSheet.title")}
      closeLabel={t("actions.keepTesting")}
      onClose={onKeepTesting}
      actions={
        <>
          <Button
            kind="primary"
            size="lg"
            block
            label={t("actions.finish")}
            onPress={onFinish}
          />
          <Button
            kind="secondary"
            size="lg"
            block
            label={t("actions.keepTesting")}
            onPress={onKeepTesting}
          />
        </>
      }
    >
      <Text className="text-body-mobile text-text">
        {t("finishSheet.body", { count: untested.length, labels })}
      </Text>
    </Sheet>
  );
}
// K3's finish confirmation: asked only when a point has no results, naming those points; "Keep testing" closes it.
