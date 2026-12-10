import { getMessages, getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { RouteGate } from "@/components/layout/route-gate";
import { routeMetadata } from "@/components/layout/route-stub";
import { navEntry } from "@/config/navigation";
import { BrandingPage, brandingWords } from "@/features/admin";
import { ReadVisitProvider } from "@/lib/reads/read-visit";

type SettingsBrandingPageProps = { params: Promise<{ workspaceId: string }> };

export function generateMetadata() {
  return routeMetadata("settings.branding");
}

export default async function SettingsBrandingPage({
  params,
}: SettingsBrandingPageProps) {
  const { workspaceId } = await params;
  const [shell, messages, access] = await Promise.all([
    getTranslations("shell"),
    getMessages(),
    readAccessWords(),
  ]);
  const page = shell(navEntry("settings.branding").title);
  return (
    <RouteGate id="settings.branding" page={page} words={access}>
      <ReadVisitProvider>
        <BrandingPage
          workspaceId={workspaceId}
          words={brandingWords(messages.settings)}
          access={access}
        />
      </ReadVisitProvider>
    </RouteGate>
  );
}
// The Branding route (J20): its words read on the server, the page behind the route guard, which loads its data inside it.
