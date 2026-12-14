import { useTranslations } from "use-intl";

import { Toast, type ToastTone } from "@/components/toast";

import type { TodayNotice as Notice } from "../store/visits-store";

type TodayNoticeProps = { notice: Notice; onDismiss: () => void };

function toneFor(notice: Notice): ToastTone {
  return notice.kind === "refreshFailed" || notice.kind === "rateLimited"
    ? "alert"
    : "status";
}

function useNoticeText(notice: Notice): string {
  const t = useTranslations("visits.notice");
  if (notice.kind === "visitsReady")
    return t("visitsReady", { count: notice.count });
  if (notice.kind === "finished") return t("finished", { site: notice.site });
  if (notice.kind === "refreshFailed")
    return t("refreshFailed", { cause: notice.cause });
  if (notice.kind === "rateLimited")
    return t("rateLimited", { seconds: notice.seconds });
  return t("offline");
}

export function TodayNotice({ notice, onDismiss }: TodayNoticeProps) {
  const t = useTranslations("visits.notice");
  const message = useNoticeText(notice);
  return (
    <Toast
      key={message}
      message={message}
      tone={toneFor(notice)}
      dismissLabel={t("dismiss")}
      onHide={onDismiss}
    />
  );
}
// K2's toast: the last refresh, download or finish result at the foot of Today, gone after a few seconds or on dismiss.
