import { getTranslations } from "next-intl/server";

import { routeMetadata } from "@/components/layout/route-stub";
import { SignInCard, signInWords } from "@/features/account";
import { StoreRegistryProvider } from "@/lib/store/store-registry-provider";

export function generateMetadata() {
  return routeMetadata("auth.signIn");
}

export default async function AuthSignInPage() {
  const auth = await getTranslations("auth");
  const words = signInWords((key) => auth.raw(key));
  return (
    <StoreRegistryProvider scope="sign-in">
      <SignInCard words={words} />
    </StoreRegistryProvider>
  );
}
// The Sign in route (A1): its words and one store registry around the sign-in card, inside the (auth) layout's frame and footer.
