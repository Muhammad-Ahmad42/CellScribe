import { useTranslations } from "use-intl";

import { Toast } from "@/components/toast";

import { useNotice, useTell } from "../hooks/use-session";
import { useSessionFormat } from "../hooks/use-session-format";

export function NoticeToast() {
  const t = useTranslations("session");
  const notice = useNotice();
  const tell = useTell();
  const format = useSessionFormat();
  if (!notice) return null;
  const at = notice.values?.at;
  const values = {
    ...notice.values,
    time: typeof at === "string" ? format.time(at) : "",
  };
  return (
    <Toast
      message={t(`toasts.${notice.key}`, values)}
      tone={notice.tone}
      dismissLabel={t("common.dismiss")}
      onHide={() => tell(null)}
    />
  );
}
// The session's toast on K4 and K5: the latest notice from the session store in words, alert-toned when something failed.
