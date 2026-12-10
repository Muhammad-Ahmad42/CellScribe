import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { routeMetadata } from "@/components/layout/route-stub";
import {
  InvitationCard,
  invitationWords,
  passwordWords,
} from "@/features/account";
import { StoreRegistryProvider } from "@/lib/store/store-registry-provider";

export async function generateMetadata() {
  return {
    ...(await routeMetadata("auth.acceptInvitation")),
    referrer: "no-referrer" as const,
  };
}

export default async function AuthAcceptInvitationPage({
  params,
}: {
  params: Promise<{ invitationToken: string }>;
}) {
  const { invitationToken } = await params;
  const auth = await getTranslations("auth");
  const access = await readAccessWords();
  return (
    <StoreRegistryProvider scope="invitation">
      <InvitationCard
        token={invitationToken}
        words={invitationWords((key) => auth.raw(key))}
        password={passwordWords((key) => auth.raw(key))}
        access={access}
      />
    </StoreRegistryProvider>
  );
}
// The Accept invitation route (A2): its words and a store registry around the card; no referrer, so the token stays out of logs.
