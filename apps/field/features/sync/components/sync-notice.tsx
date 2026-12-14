import { useTranslations } from "use-intl";

import { Toast, type ToastTone } from "@/components/toast";
import { useClearQueueNotice, useQueueNotice } from "@/lib/sync/queue-hooks";
import type { QueueNotice } from "@/lib/sync/sync-queue-store";

const TONES: Record<QueueNotice["kind"], ToastTone> = {
  synced: "status",
  sent: "status",
  stillRefused: "alert",
  couldNotSync: "alert",
  rateLimited: "alert",
};

export function SyncNotice() {
  const t = useTranslations("sync");
  const notice = useQueueNotice();
  const clear = useClearQueueNotice();
  if (!notice) return null;
  const { kind, ...values } = notice;
  return (
    <Toast
      message={t(`notice.${kind}`, values)}
      tone={TONES[kind]}
      dismissLabel={t("banner.dismiss")}
      onHide={clear}
    />
  );
}
// K8's toast: the outcome of the last action, synced, sent, still refused, couldn't sync or too many requests.
