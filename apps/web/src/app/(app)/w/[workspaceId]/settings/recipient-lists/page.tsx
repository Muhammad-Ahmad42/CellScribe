import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { RecipientListsPage, recipientListWords } from "@/features/reports";
import { readRejectWords } from "@/lib/approvals/read-reject-words";

type SettingsRecipientListsPageProps = {
  params: Promise<{ workspaceId: string }>;
};

export function generateMetadata() {
  return routeMetadata("settings.recipientLists");
}

export default async function SettingsRecipientListsPage({
  params,
}: SettingsRecipientListsPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access, reject] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
    readRejectWords(),
  ]);
  const page = shell(navEntry("settings.recipientLists").title);
  return (
    <RouteGate id="settings.recipientLists" page={page} words={access}>
      <RecipientListsPage
        workspaceId={workspaceId}
        words={recipientListWords(messages.settings)}
        reject={reject}
        access={access}
      />
    </RouteGate>
  );
}
// The Recipient lists route (J11): its words and O7's read on the server, the page behind the route guard, which loads its data inside it.
