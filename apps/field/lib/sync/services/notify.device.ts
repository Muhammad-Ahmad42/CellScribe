import {
  getPermissionsAsync,
  scheduleNotificationAsync,
} from "expo-notifications";
import { createTranslator } from "use-intl";

import { APP_SCHEME } from "@/lib/config/app-config";

import messages from "../../../messages/en.json";

export type AssignedVisit = { id: string; site: string; reason: string };

const MAX_NOTICES = 3;

const t = createTranslator({
  locale: "en-GB",
  messages,
  namespace: "sync.push",
});

export function visitAssignedContent(visit: AssignedVisit) {
  return {
    title: t("visitAssignedTitle", { site: visit.site }),
    body: t("visitAssignedBody", { reason: visit.reason }),
    data: { url: `${APP_SCHEME}://visits/${visit.id}` },
  };
}

export async function noticeVisitsAssigned(
  visits: AssignedVisit[],
): Promise<number> {
  if (visits.length === 0) return 0;
  const permission = await getPermissionsAsync().catch(() => null);
  if (!permission?.granted) return 0;
  const shown = visits.slice(0, MAX_NOTICES);
  for (const visit of shown)
    await scheduleNotificationAsync({
      content: visitAssignedContent(visit),
      trigger: null,
    });
  return shown.length;
}

export const recordingNotice = () => ({
  notificationTitle: t("recordingTitle"),
  notificationBody: t("recordingBody"),
});
// The "visit assigned" notice through expo-notifications, once allowed, opening K3; and the recording notice's copy.
