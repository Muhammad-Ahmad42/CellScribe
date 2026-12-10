import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { ProfilePage, profileWords } from "@/features/account";
import { ReadVisitProvider } from "@/lib/reads/read-visit";

export function generateMetadata() {
  return routeMetadata("account.profile");
}

export default async function AccountProfilePage() {
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("account.profile").title);
  return (
    <RouteGate id="account.profile" page={page} words={access}>
      <ReadVisitProvider>
        <ProfilePage words={profileWords(messages.settings)} access={access} />
      </ReadVisitProvider>
    </RouteGate>
  );
}
// The Profile route (J1): its words read on the server, the profile behind the route guard, which loads its data inside it.
