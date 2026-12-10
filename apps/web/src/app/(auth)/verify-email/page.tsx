import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { routeMetadata } from "@/components/layout/route-stub";
import { VerifyCard, verifyWords } from "@/features/account";
import { StoreRegistryProvider } from "@/lib/store/store-registry-provider";

export async function generateMetadata() {
  return {
    ...(await routeMetadata("auth.verifyEmail")),
    referrer: "no-referrer" as const,
  };
}

export default async function AuthVerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string | string[] }>;
}) {
  const { token } = await searchParams;
  const auth = await getTranslations("auth");
  return (
    <StoreRegistryProvider scope="verify">
      <VerifyCard
        token={typeof token === "string" && token ? token : null}
        words={verifyWords((key) => auth.raw(key))}
        access={await readAccessWords()}
      />
    </StoreRegistryProvider>
  );
}
// The Verify email route (A3): its words and one store registry around the verify card; the link's token arrives in the query only.
