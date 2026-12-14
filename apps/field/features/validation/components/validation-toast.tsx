import { useTranslations } from "use-intl";

import { Toast } from "@/components/toast";

import { useClearNotice, useOfflineNotice } from "../hooks/use-refresh-verdict";

export function ValidationToast() {
  const t = useTranslations("validation");
  const offline = useOfflineNotice();
  const clear = useClearNotice();
  if (!offline) return null;
  return (
    <Toast
      tone="alert"
      message={t("refreshOffline")}
      dismissLabel={t("dismiss")}
      onHide={clear}
    />
  );
}
// The toast after a pull to refresh while offline: the verdict needs a connection.
