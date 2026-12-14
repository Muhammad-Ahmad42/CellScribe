import { Text } from "react-native";
import { useTranslations } from "use-intl";

import { Button } from "@/components/button";
import { Sheet } from "@/components/sheet";
import { useDeviceSession } from "@/lib/session/hooks";

import {
  useCloseSignOut,
  useConfirmSignOut,
  useSignOutStep,
} from "../hooks/use-settings";

export function SignOutSheet() {
  const t = useTranslations("settings.signOut");
  const step = useSignOutStep();
  const close = useCloseSignOut();
  const confirm = useConfirmSignOut();
  const workspaceName = useDeviceSession()?.workspace.name ?? "";
  const busy = step === "signingOut";
  return (
    <Sheet
      open={step !== "idle"}
      title={t("sheetTitle")}
      closeLabel={t("stay")}
      onClose={close}
      actions={
        <>
          <Button
            kind="secondary"
            size="lg"
            block
            label={t("stay")}
            disabled={busy}
            onPress={close}
          />
          <Button
            kind="danger"
            size="lg"
            block
            label={t("signOut")}
            loading={busy}
            accessibilityHint={busy ? t("signingOut") : undefined}
            onPress={() => void confirm()}
          />
        </>
      }
    >
      <Text className="text-body-mobile text-text">
        {t("sheetBody", { workspaceName })}
      </Text>
    </Sheet>
  );
}
// The sign-out confirmation (O13's short form on the phone): "Stay signed in" or "Sign out", which waits for the server before the wipe.
