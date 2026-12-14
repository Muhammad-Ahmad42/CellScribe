import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";

type StopSessionSheetProps = {
  untested: number | null;
  onStop: () => void;
  onKeep: () => void;
};

export function StopSessionSheet({
  untested,
  onStop,
  onKeep,
}: StopSessionSheetProps) {
  const t = useTranslations("session.stopSheet");
  const actions = (
    <>
      <Button
        kind="primary"
        size="lg"
        block
        label={t("stop")}
        onPress={onStop}
      />
      <Button
        kind="secondary"
        size="lg"
        block
        label={t("keep")}
        onPress={onKeep}
      />
    </>
  );
  return (
    <Sheet
      open={untested !== null}
      title={t("title")}
      closeLabel={t("keep")}
      onClose={onKeep}
      actions={actions}
    >
      <Text className="text-body-mobile text-text">
        {t("body", { n: untested ?? 0 })}
      </Text>
    </Sheet>
  );
}
// K5's "Stop the session?" sheet, shown when points haven't been tested: stop and see the results, or keep testing.
