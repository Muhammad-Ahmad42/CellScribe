import { getTranslations } from "next-intl/server";

import { routeMetadata } from "@/components/layout/route-stub";
import { ForgotCard, forgotWords } from "@/features/account";
import { StoreRegistryProvider } from "@/lib/store/store-registry-provider";

export function generateMetadata() {
  return routeMetadata("auth.forgotPassword");
}

export default async function AuthForgotPasswordPage() {
  const auth = await getTranslations("auth");
  return (
    <StoreRegistryProvider scope="forgot">
      <ForgotCard words={forgotWords((key) => auth.raw(key))} />
    </StoreRegistryProvider>
  );
}
// The Forgot password route (A4): its words and one store registry around the forgot-password card.
