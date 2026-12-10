import { getTranslations } from "next-intl/server";

import { readAccessWords } from "@/components/feedback/read-access-words";
import { routeMetadata } from "@/components/layout/route-stub";
import { passwordWords, ResetCard, resetWords } from "@/features/account";
import { StoreRegistryProvider } from "@/lib/store/store-registry-provider";

export async function generateMetadata() {
  return {
    ...(await routeMetadata("auth.resetPassword")),
    referrer: "no-referrer" as const,
  };
}

export default async function AuthResetPasswordPage({
  params,
}: {
  params: Promise<{ resetToken: string }>;
}) {
  const { resetToken } = await params;
  const auth = await getTranslations("auth");
  const access = await readAccessWords();
  return (
    <StoreRegistryProvider scope="reset">
      <ResetCard
        token={resetToken}
        words={resetWords((key) => auth.raw(key))}
        password={passwordWords((key) => auth.raw(key))}
        access={access}
      />
    </StoreRegistryProvider>
  );
}
// The Reset password route (A5): its words and one store registry around the reset card, with no referrer so the token stays out of logs.
