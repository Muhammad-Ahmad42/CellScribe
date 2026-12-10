import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import {
  NotificationPreferencesPage,
  notificationPreferencesWords,
} from "@/features/account";
import * as z from "@/lib/zod";

const messagesSchema = z.object({
  settings: z.object({ "notification-preferences": z.unknown() }),
});

export function generateMetadata() {
  return routeMetadata("account.notifications");
}

export default async function AccountNotificationsPage() {
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const { settings } = messagesSchema.parse(messages);
  const words = notificationPreferencesWords(
    settings["notification-preferences"],
  );
  const page = shell(navEntry("account.notifications").title);
  return (
    <RouteGate id="account.notifications" page={page} words={access}>
      <NotificationPreferencesPage words={words} access={access} />
    </RouteGate>
  );
}
// The Notification preferences route (J2): its words read on the server, the page behind the route guard, which loads its data inside it.
